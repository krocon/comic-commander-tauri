import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Injectable } from '@angular/core';
import { call, callOnLeave, callStream } from '../backend/call';
import { HOST } from '../backend/host';
import { imageUrl } from '../backend/image-url';
import { backendUnavailable } from '../errors/fs-error';
import { OpenedBook, ReaderEvent, ReadingPosition } from './reader.models';

/** `<token>.<page>.<width>` – a token of an open book, never a path. */
export function pagePath(token: string, index: number, width: number): string {
  return `${token}.${index}.${width}`;
}

/**
 * Typed facade of the reader commands (design 005); tests bind `FakeReaderApi`. Books are named
 * by category id + book id, pages by the token of `open`.
 */
export abstract class ReaderApi {
  abstract open(
    categoryId: string,
    bookId: string,
    onEvent: (event: ReaderEvent) => void,
  ): Promise<OpenedBook>;
  abstract close(token: string): Promise<void>;
  /** URL of a page; `width` = target width in device pixels (0 = original), `retry` > 0 asks again. */
  abstract pageUrl(token: string, index: number, width: number, retry?: number): string;
  abstract savePosition(
    categoryId: string,
    bookId: string,
    page: number,
    pages: number,
    rotation: number,
  ): Promise<void>;
  abstract loadReadingState(): Promise<Record<string, ReadingPosition>>;
  /** Returns the new state. */
  abstract toggleFullscreen(): Promise<boolean>;
  /**
   * Tells when full screen changes without `toggleFullscreen` – a browser leaves it on `Esc`
   * by itself (design 016 E7). Returns the unsubscribe function.
   */
  abstract onFullscreenChange(listener: (on: boolean) => void): () => void;
}

@Injectable()
export class BackendReaderApi extends ReaderApi {
  private readonly host = inject(HOST);
  private readonly document = inject(DOCUMENT);
  /** Books this page has open on the server – closed when the page is left. */
  private readonly tokens = new Set<string>();

  constructor() {
    super();
    const view = this.document.defaultView;
    if (this.host === 'web' && view) {
      // a tab that is closed or loaded again cannot `await close()`: the request outlives it
      const onLeave = () => {
        for (const token of this.tokens) callOnLeave('close_book', { token });
        this.tokens.clear();
      };
      view.addEventListener('pagehide', onLeave);
      inject(DestroyRef).onDestroy(() => view.removeEventListener('pagehide', onLeave));
    }
  }

  async open(
    categoryId: string,
    bookId: string,
    onEvent: (event: ReaderEvent) => void,
  ): Promise<OpenedBook> {
    let over = false;
    const opened = await callStream<OpenedBook, ReaderEvent>(
      'open_book',
      { categoryId, bookId },
      (e) => {
        if (e.kind === 'done' || e.kind === 'failed') over = true;
        onEvent(e);
      },
      // the pass may go on, but we no longer hear of it: pages not yet there count as failed
      () => {
        if (!over) onEvent({ kind: 'failed', error: backendUnavailable('connection lost') });
      },
    );
    this.tokens.add(opened.token);
    return opened;
  }

  close(token: string): Promise<void> {
    this.tokens.delete(token);
    return call<void>('close_book', { token });
  }

  pageUrl(token: string, index: number, width: number, retry = 0): string {
    // desktop: the scheme `ccpage` (design 005 E7); browser: the route `page/…` (design 016)
    const url = imageUrl('page', pagePath(token, index, width));
    return retry > 0 ? `${url}?retry=${retry}` : url;
  }

  savePosition(
    categoryId: string,
    bookId: string,
    page: number,
    pages: number,
    rotation: number,
  ): Promise<void> {
    return call<void>('save_reading_position', { categoryId, bookId, page, pages, rotation });
  }

  loadReadingState(): Promise<Record<string, ReadingPosition>> {
    return call<Record<string, ReadingPosition>>('load_reading_state');
  }

  /** Desktop: the window (a command, design 005 E11). Browser: the page, through the Fullscreen API. */
  async toggleFullscreen(): Promise<boolean> {
    if (this.host !== 'web') return call<boolean>('toggle_fullscreen');
    const doc = this.document;
    if (doc.fullscreenElement) {
      await doc.exitFullscreen();
      return false;
    }
    await doc.documentElement.requestFullscreen();
    return true;
  }

  onFullscreenChange(listener: (on: boolean) => void): () => void {
    if (this.host !== 'web') return () => undefined;
    const doc = this.document;
    const handler = () => listener(doc.fullscreenElement !== null);
    doc.addEventListener('fullscreenchange', handler);
    return () => doc.removeEventListener('fullscreenchange', handler);
  }
}
