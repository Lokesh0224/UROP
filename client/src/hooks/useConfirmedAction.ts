import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { createConfirmedAction } from '../utils/confirmedAction';

export function useConfirmedAction<T>(scope: string) {
  const action = useMemo(() => createConfirmedAction<T>(), [scope]);
  const state = useSyncExternalStore(action.subscribe, action.getSnapshot, action.getSnapshot);
  useEffect(() => () => action.dispose(), [action]);
  return { state, run: action.run };
}
