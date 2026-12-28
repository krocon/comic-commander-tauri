//! Long work in the background (design 007 E1): a slim job engine – at most **one run per
//! kind** ([`JobHub`]), a [`Control`] for cancel and pause (time without pauses), a
//! [`Reporter`] that lets at most ten progress events per second through. Kinds so far:
//! [`thumbs`] (missing covers), [`duplicates`] (finding duplicates, design 010), [`dedupe`]
//! (moving copies to the trash, design 010 E9) and [`filing`] (imports, loose books, empty
//! folders, design 021).

pub mod dedupe;
pub mod duplicates;
pub mod filing;
pub mod thumbs;

use crate::error::{FsError, FsErrorCode};
use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Condvar, Mutex, MutexGuard};
use std::time::{Duration, Instant};

fn lock<T>(m: &Mutex<T>) -> MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|e| e.into_inner())
}

/// Cancel and pause of one run.
pub struct Control {
    cancel: AtomicBool,
    /// (paused, time paused so far, paused since)
    pause: Mutex<(bool, Duration, Option<Instant>)>,
    changed: Condvar,
    started: Instant,
}

impl Default for Control {
    fn default() -> Self {
        Self {
            cancel: AtomicBool::new(false),
            pause: Mutex::new((false, Duration::ZERO, None)),
            changed: Condvar::new(),
            started: Instant::now(),
        }
    }
}

impl Control {
    pub fn cancel(&self) {
        self.cancel.store(true, Ordering::SeqCst);
        let _g = lock(&self.pause);
        self.changed.notify_all();
    }

    pub fn cancelled(&self) -> bool {
        self.cancel.load(Ordering::SeqCst)
    }

    /// The flag for the budgets of `book::` (cancel reaches a running cover).
    pub fn cancel_flag(&self) -> &AtomicBool {
        &self.cancel
    }

    pub fn set_paused(&self, paused: bool) {
        let mut p = lock(&self.pause);
        if paused == p.0 {
            return;
        }
        if paused {
            p.2 = Some(Instant::now());
        } else if let Some(since) = p.2.take() {
            p.1 += since.elapsed();
        }
        p.0 = paused;
        self.changed.notify_all();
    }

    pub fn paused(&self) -> bool {
        lock(&self.pause).0
    }

    /// Blocks while paused; `false` = cancelled, stop.
    pub fn wait_while_paused(&self) -> bool {
        let mut p = lock(&self.pause);
        while p.0 && !self.cancelled() {
            p = self.changed.wait(p).unwrap_or_else(|e| e.into_inner());
        }
        !self.cancelled()
    }

    /// Time the run worked (pauses not counted).
    pub fn elapsed(&self) -> Duration {
        let p = lock(&self.pause);
        let paused = p.1 + p.2.map_or(Duration::ZERO, |s| s.elapsed());
        self.started.elapsed().saturating_sub(paused)
    }
}

/// Lets an event through at most every `interval`; the last state is sent by the caller at the
/// end (`done`), so nothing is lost.
pub struct Reporter {
    interval: Duration,
    last: Option<Instant>,
}

/// At most ten progress events per second (design 007, Anforderung 3).
pub const REPORT_EVERY: Duration = Duration::from_millis(100);

impl Reporter {
    pub fn new(interval: Duration) -> Self {
        Self {
            interval,
            last: None,
        }
    }

    /// `true` when an event may go out now.
    pub fn due(&mut self) -> bool {
        let now = Instant::now();
        if self
            .last
            .is_some_and(|l| now.duration_since(l) < self.interval)
        {
            return false;
        }
        self.last = Some(now);
        true
    }
}

/// A listener of a [`Broadcast`].
pub type Listener<E> = Arc<dyn Fn(E) + Send + Sync>;

/// Says whether somebody still reads what a listener passes on (an event stream of the server:
/// its client is connected).
pub type Alive = Arc<dyn Fn() -> bool + Send + Sync>;

struct BroadcastInner<E> {
    /// A listener without [`Alive`] stays until the run is over.
    listeners: Vec<(Listener<E>, Option<Alive>)>,
    last: Option<E>,
    closed: bool,
}

/// The events of one run for any number of listeners (design 016 E11): a browser tab that was
/// loaded again – or a second device – joins the running job and first gets the last state.
/// The desktop app has one listener, the window.
pub struct Broadcast<E> {
    inner: Mutex<BroadcastInner<E>>,
}

/// Calls a listener; a panicking one never takes the job thread down.
fn deliver<E>(listener: &Listener<E>, event: E) {
    let _ = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| listener(event)));
}

impl<E: Clone> Broadcast<E> {
    pub fn new() -> Arc<Self> {
        Arc::new(Self {
            inner: Mutex::new(BroadcastInner {
                listeners: Vec::new(),
                last: None,
                closed: false,
            }),
        })
    }

    /// Adds a listener – it gets the last event at once; `false` when the run is over.
    pub fn subscribe(&self, listener: Listener<E>) -> bool {
        self.subscribe_while(listener, None)
    }

    /// [`Self::subscribe`] for a listener that may go before the run is over: once `alive` says
    /// no, it is let go with the next event or the next listener (review 016 #2 – a paused job
    /// sends nothing, and every reloaded browser tab is a new listener).
    pub fn subscribe_while(&self, listener: Listener<E>, alive: Option<Alive>) -> bool {
        let mut inner = lock(&self.inner);
        if inner.closed {
            return false;
        }
        Self::prune(&mut inner);
        if let Some(last) = inner.last.clone() {
            deliver(&listener, last);
        }
        inner.listeners.push((listener, alive));
        true
    }

    fn prune(inner: &mut BroadcastInner<E>) {
        inner.listeners.retain(|(_, alive)| {
            alive.as_ref().is_none_or(|a| {
                // a check that panics counts as gone
                std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| a())).unwrap_or(false)
            })
        });
    }

    /// Sends to every listener. The lock is held, so every listener sees the events in order;
    /// listeners only pass the event on (a channel), they never block.
    pub fn send(&self, event: E) {
        let mut inner = lock(&self.inner);
        Self::prune(&mut inner);
        for (l, _) in &inner.listeners {
            deliver(l, event.clone());
        }
        inner.last = Some(event);
    }

    /// Listeners held right now (those that are gone leave with the next event or listener).
    pub fn listeners(&self) -> usize {
        lock(&self.inner).listeners.len()
    }

    /// The run is over: the listeners are let go (an event stream ends when its listener drops).
    pub fn close(&self) {
        let listeners = {
            let mut inner = lock(&self.inner);
            inner.closed = true;
            inner.last = None;
            std::mem::take(&mut inner.listeners)
        };
        drop(listeners);
    }
}

/// The books of a category for a job: the scan cache, else a fresh walk (cancellable,
/// review 007 #4). Shared by the jobs that work on "all books of a category" (007 E4, 010 E4).
pub(crate) fn books_of(
    cache_dir: &std::path::Path,
    base_dir: &str,
    extensions: &[String],
    control: &Control,
) -> Result<Vec<crate::model::BookEntry>, FsError> {
    if let Some(c) = crate::scan_cache::read(cache_dir, base_dir, extensions) {
        return Ok(c.books);
    }
    let mut books = Vec::new();
    crate::scan::walk(
        std::path::Path::new(base_dir),
        &crate::scan::WalkOptions::new(extensions),
        control.cancel_flag(),
        &mut |e, _| {
            if let crate::scan::WalkEvent::Book(b) = e {
                books.push(b);
            }
        },
    )?;
    Ok(books)
}

/// Kind → (id, control) of the running jobs.
type RunningMap = Arc<Mutex<HashMap<&'static str, (String, Arc<Control>)>>>;

/// The running jobs, one per kind.
#[derive(Default)]
pub struct JobHub {
    running: RunningMap,
    next: AtomicU64,
}

/// Keeps a run registered; dropping it (end of the run, also on panic) frees the kind.
pub struct Running {
    running: RunningMap,
    kind: &'static str,
    pub id: String,
    pub control: Arc<Control>,
}

impl Drop for Running {
    fn drop(&mut self) {
        let mut r = lock(&self.running);
        if r.get(self.kind).is_some_and(|(id, _)| *id == self.id) {
            r.remove(self.kind);
        }
    }
}

impl JobHub {
    /// Registers a run of `kind`; `job_running` when one is running already.
    pub fn start(&self, kind: &'static str) -> Result<Running, FsError> {
        let mut r = lock(&self.running);
        if r.contains_key(kind) {
            return Err(FsError::new(
                FsErrorCode::JobRunning,
                format!("a {kind} job is running already"),
                None,
            ));
        }
        let id = format!("{kind}-{}", self.next.fetch_add(1, Ordering::Relaxed) + 1);
        let control = Arc::new(Control::default());
        r.insert(kind, (id.clone(), control.clone()));
        Ok(Running {
            running: self.running.clone(),
            kind,
            id,
            control,
        })
    }

    pub fn control(&self, id: &str) -> Option<Arc<Control>> {
        lock(&self.running)
            .values()
            .find(|(i, _)| i == id)
            .map(|(_, c)| c.clone())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_run_per_kind() {
        let hub = JobHub::default();
        let a = hub.start("thumbs").unwrap();
        assert_eq!(
            hub.start("thumbs").err().map(|e| e.code),
            Some(FsErrorCode::JobRunning)
        );
        assert!(hub.start("other").is_ok());
        assert!(hub.control(&a.id).is_some());
        let id = a.id.clone();
        drop(a);
        assert!(hub.control(&id).is_none());
        let b = hub.start("thumbs").unwrap();
        assert_ne!(b.id, id);
    }

    #[test]
    fn pause_blocks_and_does_not_count_as_time() {
        let c = Arc::new(Control::default());
        c.set_paused(true);
        let c2 = c.clone();
        let t = std::thread::spawn(move || c2.wait_while_paused());
        std::thread::sleep(Duration::from_millis(150));
        assert!(!t.is_finished());
        c.set_paused(false);
        assert!(t.join().unwrap());
        assert!(
            c.elapsed() < Duration::from_millis(100),
            "{:?}",
            c.elapsed()
        );
        // cancel wakes a paused worker
        c.set_paused(true);
        let c3 = c.clone();
        let t = std::thread::spawn(move || c3.wait_while_paused());
        std::thread::sleep(Duration::from_millis(50));
        c.cancel();
        assert!(!t.join().unwrap());
    }

    fn recorder() -> (Listener<u32>, Arc<Mutex<Vec<u32>>>) {
        let log = Arc::new(Mutex::new(Vec::new()));
        let l = log.clone();
        (Arc::new(move |e| lock(&l).push(e)), log)
    }

    /// Review 016 #2: a listener that says it is gone leaves with the next event or the next
    /// listener; one without such a check stays to the end.
    #[test]
    fn broadcast_lets_dead_listeners_go() {
        use std::sync::atomic::{AtomicBool, Ordering};
        let bus = Broadcast::<u32>::new();
        let (keeper, keeper_log) = recorder();
        bus.subscribe(keeper);
        let flags: Vec<Arc<AtomicBool>> = (0..3).map(|_| Arc::new(AtomicBool::new(true))).collect();
        let logs: Vec<_> = flags
            .iter()
            .map(|flag| {
                let (l, log) = recorder();
                let f = flag.clone();
                assert!(bus.subscribe_while(l, Some(Arc::new(move || f.load(Ordering::SeqCst)))));
                log
            })
            .collect();
        assert_eq!(bus.listeners(), 4);
        bus.send(1);
        // by an event
        flags[0].store(false, Ordering::SeqCst);
        bus.send(2);
        assert_eq!(bus.listeners(), 3);
        assert_eq!(*lock(&logs[0]), [1]);
        assert_eq!(*lock(&logs[1]), [1, 2]);
        // by a new listener – nothing is sent (a paused job)
        flags[1].store(false, Ordering::SeqCst);
        let (late, late_log) = recorder();
        bus.subscribe(late);
        assert_eq!(bus.listeners(), 3);
        assert_eq!(*lock(&late_log), [2]);
        // a check that panics counts as gone
        bus.subscribe_while(recorder().0, Some(Arc::new(|| panic!("gone badly"))));
        bus.send(3);
        assert_eq!(bus.listeners(), 3);
        assert_eq!(*lock(&keeper_log), [1, 2, 3]);
        assert_eq!(*lock(&logs[2]), [1, 2, 3]);
    }

    /// Design 016 E11: a late listener gets the last state, then everything; `close` lets the
    /// listeners go.
    #[test]
    fn broadcast_serves_late_listeners_and_ends() {
        let bus = Broadcast::<u32>::new();
        bus.send(1); // nobody listens yet
        let (first, first_log) = recorder();
        assert!(bus.subscribe(first.clone()));
        bus.send(2);
        let (late, late_log) = recorder();
        assert!(bus.subscribe(late.clone()));
        bus.send(3);
        assert_eq!(*lock(&first_log), [1, 2, 3]);
        assert_eq!(*lock(&late_log), [2, 3], "the last state first");
        // a panicking listener does not stop the others
        assert!(bus.subscribe(Arc::new(|_| panic!("boom"))));
        bus.send(4);
        assert_eq!(*lock(&first_log), [1, 2, 3, 4]);
        // the bus holds the listeners until the run is over
        assert_eq!(Arc::strong_count(&first), 2);
        bus.close();
        assert_eq!(Arc::strong_count(&first), 1);
        assert_eq!(Arc::strong_count(&late), 1);
        let (after, after_log) = recorder();
        assert!(!bus.subscribe(after), "over: nobody joins");
        bus.send(5);
        assert!(lock(&after_log).is_empty());
        assert_eq!(*lock(&first_log), [1, 2, 3, 4]);
    }

    #[test]
    fn reporter_throttles() {
        let mut r = Reporter::new(Duration::from_millis(100));
        assert!(r.due());
        assert!(!r.due());
        std::thread::sleep(Duration::from_millis(110));
        assert!(r.due());
        let mut count = 0;
        let start = Instant::now();
        while start.elapsed() < Duration::from_millis(500) {
            if r.due() {
                count += 1;
            }
        }
        assert!(count <= 6, "{count}");
    }
}
