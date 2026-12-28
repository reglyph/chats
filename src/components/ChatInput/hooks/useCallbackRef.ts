import * as React from 'react';
import { useLayout } from '../../../shared/hooks/useLayout.js';

// Keep event handlers stable without exposing callbacks from an uncommitted render.
export function useCallbackRef<Args extends unknown[]>(
  callback: (...args: Args) => void,
) {
  const latest = React.useRef(callback);

  useLayout(() => {
    latest.current = callback;
  });

  return React.useCallback((...args: Args) => latest.current(...args), []);
}
