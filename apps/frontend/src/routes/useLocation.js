import { useMemo, useSyncExternalStore } from 'react';
import { getLocationSnapshot, subscribeNavigation } from '../services/navigation.js';

export function useLocation() {
  const snapshot = useSyncExternalStore(subscribeNavigation, getLocationSnapshot);
  return useMemo(() => new URL(snapshot, window.location.origin), [snapshot]);
}
