import { getApiErrorMessage } from './duplicateFlow';

export type ActionState<T> =
  | { phase: 'idle' | 'pending' }
  | { phase: 'success'; value: T }
  | { phase: 'error'; message: string };

/** One in-flight mutation per control. A disposed view cannot receive a late result. */
export function createConfirmedAction<T>() {
  let state: ActionState<T> = { phase: 'idle' };
  let generation = 0;
  const listeners = new Set<() => void>();
  const publish = (next: ActionState<T>) => { state = next; listeners.forEach((listener) => listener()); };
  return {
    getSnapshot: () => state,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    async run(operation: () => Promise<T>) {
      if (state.phase === 'pending') return false;
      const ticket = ++generation;
      publish({ phase: 'pending' });
      try {
        const value = await operation();
        if (ticket !== generation) return false;
        publish({ phase: 'success', value });
        return true;
      } catch (error) {
        if (ticket === generation) publish({ phase: 'error', message: getApiErrorMessage(error) });
        return false;
      }
    },
    dispose() { generation++; state = { phase: 'idle' }; listeners.clear(); },
  };
}

export type ReportReceipt = { id: string; reference?: string; kind: 'created' | 'supported' };

export function receiptFromReport(report: { _id: string; reference?: string }): ReportReceipt {
  if (!report || typeof report._id !== 'string' || !report._id.trim()) {
    throw new Error('The report reference could not be read. Check My Issues before trying again.');
  }
  return { id: report._id, ...(report.reference ? { reference: report.reference } : {}), kind: 'created' };
}
