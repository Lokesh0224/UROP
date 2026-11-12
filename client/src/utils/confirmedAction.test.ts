import { describe, expect, it, vi } from 'vitest';
import { createConfirmedAction, receiptFromReport } from './confirmedAction';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

describe('confirmed mutation feedback', () => {
  it('locks synchronously and never celebrates a pending response', async () => {
    const response = deferred<number>();
    const action = createConfirmedAction<number>();
    const mutation = vi.fn(() => response.promise);
    const first = action.run(mutation);
    expect(action.getSnapshot()).toEqual({ phase: 'pending' });
    expect(await action.run(mutation)).toBe(false);
    expect(mutation).toHaveBeenCalledTimes(1);
    response.resolve(42);
    expect(await first).toBe(true);
    expect(action.getSnapshot()).toEqual({ phase: 'success', value: 42 });
  });

  it('keeps the backend error and unlocks for a successful retry', async () => {
    const action = createConfirmedAction<number>();
    expect(await action.run(async () => { throw { response: { data: { message: 'Yearly upvote limit reached' } } }; })).toBe(false);
    expect(action.getSnapshot()).toEqual({ phase: 'error', message: 'Yearly upvote limit reached' });
    expect(await action.run(async () => 9)).toBe(true);
    expect(action.getSnapshot()).toEqual({ phase: 'success', value: 9 });
  });

  it('ignores a late response after navigating away', async () => {
    const response = deferred<number>();
    const action = createConfirmedAction<number>();
    const listener = vi.fn();
    action.subscribe(listener);
    const pending = action.run(() => response.promise);
    action.dispose();
    response.resolve(7);
    expect(await pending).toBe(false);
    expect(action.getSnapshot()).toEqual({ phase: 'idle' });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('does not let an old response overwrite a later view request', async () => {
    const first = deferred<number>();
    const action = createConfirmedAction<number>();
    const old = action.run(() => first.promise);
    action.dispose();
    await action.run(async () => 2);
    first.resolve(1);
    await old;
    expect(action.getSnapshot()).toEqual({ phase: 'success', value: 2 });
  });

  it('removes unsubscribed listeners', async () => {
    const action = createConfirmedAction<void>();
    const listener = vi.fn();
    action.subscribe(listener)();
    await action.run(async () => {});
    expect(listener).not.toHaveBeenCalled();
  });

  it('does not create a receipt when submission fails', async () => {
    const action = createConfirmedAction<ReturnType<typeof receiptFromReport>>();
    const response = deferred<{ _id: string }>();
    const pending = action.run(async () => receiptFromReport(await response.promise));
    expect(action.getSnapshot().phase).toBe('pending');
    response.reject(new Error('Report could not be saved'));
    await pending;
    expect(action.getSnapshot()).toEqual({ phase: 'error', message: 'Report could not be saved' });
  });

  it('uses the exact server-issued report ID', () => {
    expect(receiptFromReport({ _id: '507f1f77bcf86cd799439011' })).toEqual({ id: '507f1f77bcf86cd799439011', kind: 'created' });
  });

  it.each(['', '   '])('rejects an absent server reference (%j)', (id) => {
    expect(() => receiptFromReport({ _id: id })).toThrow('Check My Issues');
  });
});
