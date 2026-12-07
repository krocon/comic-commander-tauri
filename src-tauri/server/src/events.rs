//! The events of a command as the answer stream of its request (design 016 E5): where the
//! desktop app hands a `Channel` to a command, the browser reads `text/event-stream` from the
//! very request that started the scan, the book or the job.
//!
//! ```text
//! event: result     the return value of the command (first, once)
//! event: message    one event of the run (ScanEvent, ReaderEvent, JobEvent) – as often as needed
//! : ping            every 15 s, so that no proxy closes a quiet stream
//! event: end        the run let its listener go – the stream is complete
//! ```
//!
//! A stream that stops **without** `end` was cut off (connection lost, or the client did not
//! keep up); the frontend then reports the run as failed.
//!
//! The run's thread never waits for a browser: events are serialised where they are made and
//! put into a bounded queue; when it is full the listener is let go ([`Outbox::push`]).

use axum::response::sse::{Event, KeepAlive, Sse};
use axum::response::{IntoResponse, Response};
use futures_core::Stream;
use serde::Serialize;
use std::convert::Infallible;
use std::pin::Pin;
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::task::{Context, Poll};
use std::time::Duration;
use tokio::sync::mpsc;

/// Events waiting for a client at most. The biggest burst is the cached list of a library in
/// parts of 2 000 books (`scan_hub::MESSAGE_BOOKS`): 500 000 books are 250 events.
pub const MAX_QUEUED: usize = 512;
/// Event streams open at once; more are refused with `busy`.
pub const MAX_STREAMS: usize = 32;
pub const KEEP_ALIVE: Duration = Duration::from_secs(15);

/// One of [`MAX_STREAMS`] places; free again when the stream is dropped.
pub struct Permit(Arc<AtomicUsize>);

impl Permit {
    pub fn take(counter: &Arc<AtomicUsize>, max: usize) -> Option<Permit> {
        let mut taken = counter.load(Ordering::SeqCst);
        loop {
            if taken >= max {
                return None;
            }
            match counter.compare_exchange(taken, taken + 1, Ordering::SeqCst, Ordering::SeqCst) {
                Ok(_) => return Some(Permit(counter.clone())),
                Err(now) => taken = now,
            }
        }
    }
}

impl Drop for Permit {
    fn drop(&mut self) {
        self.0.fetch_sub(1, Ordering::SeqCst);
    }
}

/// Where a run puts its events. The run holds it (inside its sink); when the run drops it, the
/// stream ends with `end`.
pub struct Outbox {
    tx: Mutex<Option<mpsc::Sender<String>>>,
    /// The listener was let go before the run was over.
    lost: Arc<AtomicBool>,
}

impl Outbox {
    /// Queues an event (JSON). Never blocks: a full queue – or a client that is gone – lets the
    /// listener go, later events are dropped.
    pub fn push(&self, json: String) {
        let mut tx = self.tx.lock().unwrap_or_else(|e| e.into_inner());
        let Some(sender) = tx.as_ref() else { return };
        if sender.try_send(json).is_err() {
            self.lost.store(true, Ordering::SeqCst);
            *tx = None;
        }
    }

    pub fn send<T: Serialize>(&self, event: &T) {
        // nobody there: do not even write the JSON (review 016 #2)
        if !self.is_open() {
            return;
        }
        if let Ok(json) = serde_json::to_string(event) {
            self.push(json);
        }
    }

    /// Somebody still reads: the stream exists and was not cut off. A run that keeps listeners
    /// for a long time asks this to let the dead ones go (`cc_lib::jobs::Alive`).
    pub fn is_open(&self) -> bool {
        self.tx
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .as_ref()
            .is_some_and(|tx| !tx.is_closed())
    }
}

/// The stream side: `result` first, then the events, then `end`.
pub struct EventStream {
    first: Option<Event>,
    rx: mpsc::Receiver<String>,
    lost: Arc<AtomicBool>,
    ended: bool,
    _permit: Permit,
}

impl EventStream {
    /// The return value of the command – the first frame.
    pub fn result<T: Serialize>(&mut self, value: &T) {
        let json = serde_json::to_string(value).unwrap_or_else(|_| "null".into());
        self.first = Some(Event::default().event("result").data(json));
    }
}

impl Stream for EventStream {
    type Item = Result<Event, Infallible>;

    fn poll_next(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Option<Self::Item>> {
        let me = self.get_mut();
        if let Some(first) = me.first.take() {
            return Poll::Ready(Some(Ok(first)));
        }
        if me.ended {
            return Poll::Ready(None);
        }
        match me.rx.poll_recv(cx) {
            Poll::Ready(Some(json)) => {
                Poll::Ready(Some(Ok(Event::default().event("message").data(json))))
            }
            Poll::Ready(None) => {
                me.ended = true;
                if me.lost.load(Ordering::SeqCst) {
                    // cut off: no `end`, the client knows the run is not complete
                    Poll::Ready(None)
                } else {
                    Poll::Ready(Some(Ok(Event::default().event("end").data("{}"))))
                }
            }
            Poll::Pending => Poll::Pending,
        }
    }
}

/// A queue for the events of one run and the stream that empties it.
pub fn channel(permit: Permit) -> (Arc<Outbox>, EventStream) {
    let (tx, rx) = mpsc::channel(MAX_QUEUED);
    let lost = Arc::new(AtomicBool::new(false));
    (
        Arc::new(Outbox {
            tx: Mutex::new(Some(tx)),
            lost: lost.clone(),
        }),
        EventStream {
            first: None,
            rx,
            lost,
            ended: false,
            _permit: permit,
        },
    )
}

/// The stream as the answer of a request. `X-Accel-Buffering: no` keeps nginx (Nginx Proxy
/// Manager, SWAG) from collecting the events.
pub fn response(stream: EventStream) -> Response {
    let sse = Sse::new(stream).keep_alive(KeepAlive::new().interval(KEEP_ALIVE).text("ping"));
    ([("x-accel-buffering", "no")], sse).into_response()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::future::poll_fn;

    fn permit() -> (Arc<AtomicUsize>, Permit) {
        let counter = Arc::new(AtomicUsize::new(0));
        let p = Permit::take(&counter, MAX_STREAMS).unwrap();
        (counter, p)
    }

    async fn next(stream: &mut EventStream) -> Option<Event> {
        poll_fn(|cx| Pin::new(&mut *stream).poll_next(cx))
            .await
            .map(|r| r.unwrap())
    }

    /// The text of an event as it goes over the wire.
    fn wire(event: Event) -> String {
        format!("{event:?}")
    }

    /// Review 016 #2: a run asks its listener whether the client is still there.
    #[tokio::test]
    async fn an_outbox_knows_when_nobody_reads() {
        let (_, p) = permit();
        let (outbox, stream) = channel(p);
        assert!(outbox.is_open());
        drop(stream); // the client went away
        assert!(!outbox.is_open());
        outbox.send(&serde_json::json!({"kind": "late"})); // dropped, no panic
        // cut off because the client was too slow
        let (_, p) = permit();
        let (outbox, _stream) = channel(p);
        for _ in 0..=MAX_QUEUED {
            outbox.push("{}".into());
        }
        assert!(!outbox.is_open());
    }

    #[tokio::test]
    async fn result_first_then_the_events_then_end() {
        let (counter, p) = permit();
        let (outbox, mut stream) = channel(p);
        // events made while the command still ran wait behind the result
        outbox.send(&serde_json::json!({"kind": "started"}));
        stream.result(&serde_json::json!({"token": "t"}));
        let first = wire(next(&mut stream).await.unwrap());
        assert!(
            first.contains("result") && first.contains("token"),
            "{first}"
        );
        let second = wire(next(&mut stream).await.unwrap());
        assert!(
            second.contains("message") && second.contains("started"),
            "{second}"
        );
        outbox.push("{\"kind\":\"done\"}".into());
        assert!(wire(next(&mut stream).await.unwrap()).contains("done"));
        // the run lets its listener go: `end`, then nothing
        drop(outbox);
        assert!(wire(next(&mut stream).await.unwrap()).contains("end"));
        assert!(next(&mut stream).await.is_none());
        assert!(next(&mut stream).await.is_none());
        assert_eq!(counter.load(Ordering::SeqCst), 1);
        drop(stream);
        assert_eq!(counter.load(Ordering::SeqCst), 0, "the place is free again");
    }

    #[tokio::test]
    async fn a_client_that_does_not_keep_up_is_let_go_without_end() {
        let (_counter, p) = permit();
        let (outbox, mut stream) = channel(p);
        for i in 0..MAX_QUEUED + 10 {
            outbox.push(format!("{i}"));
        }
        // what fitted is delivered, then the stream stops – without `end`
        let mut seen = 0;
        while let Some(event) = next(&mut stream).await {
            assert!(!wire(event).contains("end"));
            seen += 1;
        }
        assert_eq!(seen, MAX_QUEUED);
        // later events go nowhere and cost nothing
        outbox.push("late".into());
    }

    #[tokio::test]
    async fn a_client_that_is_gone_does_not_disturb_the_run() {
        let (counter, p) = permit();
        let (outbox, stream) = channel(p);
        drop(stream);
        assert_eq!(counter.load(Ordering::SeqCst), 0);
        outbox.push("x".into());
        outbox.push("y".into());
        assert!(outbox.tx.lock().unwrap().is_none());
    }

    #[test]
    fn places_are_limited() {
        let counter = Arc::new(AtomicUsize::new(0));
        let held: Vec<Permit> = (0..3).map(|_| Permit::take(&counter, 3).unwrap()).collect();
        assert!(Permit::take(&counter, 3).is_none());
        drop(held);
        assert!(Permit::take(&counter, 3).is_some());
    }
}
