import { DestroyRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BackendStatus } from './backend-status';
import { Host, HOST } from './host';
import { ServerHealth } from './http';

const tick = () => new Promise((r) => setTimeout(r));

function setup(host: Host) {
  TestBed.configureTestingModule({ providers: [{ provide: HOST, useValue: host }] });
  const status = TestBed.inject(BackendStatus);
  let instance: string | null = 'first';
  let asked = 0;
  const health = (): Promise<ServerHealth | null> => {
    asked++;
    return Promise.resolve(instance ? { status: 'ok', version: '1.0.1', instance } : null);
  };
  status.start(TestBed.inject(DestroyRef), health);
  // the page comes to the front again: the moment to look
  const look = async () => {
    document.dispatchEvent(new Event('visibilitychange'));
    await tick();
  };
  return {
    status,
    look,
    asked: () => asked,
    answer: (i: string | null) => (instance = i),
  };
}

describe('BackendStatus', () => {
  it('notices a server that was started again', async () => {
    const s = setup('web');
    await tick();
    expect(s.asked()).toBe(1);
    expect(s.status.restarted()).toBe(false);
    await s.look();
    expect(s.status.restarted()).toBe(false);
    // the server is down for a moment (the container is being replaced): no verdict
    s.answer(null);
    await s.look();
    expect(s.status.restarted()).toBe(false);
    // another process answers
    s.answer('second');
    await s.look();
    expect(s.status.restarted()).toBe(true);
    // it stays that way until the page is loaded again
    s.answer('first');
    await s.look();
    expect(s.status.restarted()).toBe(true);
  });

  it('stops looking when the app goes away', async () => {
    const s = setup('web');
    await tick();
    TestBed.resetTestingModule();
    const before = s.asked();
    await s.look();
    expect(s.asked()).toBe(before);
  });

  it('does nothing in the desktop app', async () => {
    const s = setup('desktop');
    await s.look();
    expect(s.asked()).toBe(0);
    expect(s.status.restarted()).toBe(false);
  });
});
