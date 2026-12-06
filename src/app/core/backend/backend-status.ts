import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { HOST } from './host';
import { httpHealth } from './http';

/** Pause between two looks at the server while the page is visible. */
export const HEALTH_INTERVAL_MS = 60_000;

/**
 * Notices that the server was started again (design 016 E11): a container update while a tab
 * stays open. The new process knows neither the books of the old scans nor the open book –
 * covers and pages of this page answer 404 until it is loaded again. Asks `api/health` now and
 * then while the page is visible; the desktop app never needs it.
 */
@Injectable({ providedIn: 'root' })
export class BackendStatus {
  private readonly host = inject(HOST);
  private readonly document = inject(DOCUMENT);
  private instance: string | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;

  /** The server this page was loaded from is gone – another one answers. */
  readonly restarted = signal(false);

  /** Starts watching (once, by the root component). */
  start(destroyRef: DestroyRef, health: typeof httpHealth = httpHealth): void {
    if (this.host !== 'web' || this.timer !== undefined) return;
    const check = async () => {
      if (this.document.visibilityState === 'hidden') return;
      const h = await health();
      if (!h) return;
      if (this.instance === null) this.instance = h.instance;
      else if (this.instance !== h.instance) this.restarted.set(true);
    };
    void check();
    this.timer = setInterval(() => void check(), HEALTH_INTERVAL_MS);
    const onVisible = () => void check();
    this.document.addEventListener('visibilitychange', onVisible);
    destroyRef.onDestroy(() => {
      clearInterval(this.timer);
      this.timer = undefined;
      this.document.removeEventListener('visibilitychange', onVisible);
    });
  }

  /** Loads the page again (the "Reload" of the notice). */
  reload(): void {
    this.document.defaultView?.location.reload();
  }
}
