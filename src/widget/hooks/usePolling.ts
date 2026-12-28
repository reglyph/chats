import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { ChatClient, Conversation } from '../../client/index.js';

function watchVisibility(update: () => void) {
  document.addEventListener('visibilitychange', update);

  return () => document.removeEventListener('visibilitychange', update);
}

export function visible() {
  return !document.hidden;
}

export function usePolling(client: ChatClient, state: Conversation) {
  const active = useSyncExternalStore(watchVisibility, visible);
  const connected = active && !state.loading && !state.error;
  const attempts = useRef(0);

  // Keep the cursor current while minimized. The client serializes requests.
  useEffect(() => {
    if (!connected) return;

    const poll = () => {
      if (!visible()) return;
      if (state.updateError) attempts.current++;

      void client.poll();
    };

    if (state.updateError) {
      if (!state.updateError.retryable || attempts.current >= 2) return;

      const timer = setTimeout(poll, 2400 * 2 ** attempts.current);

      return () => clearTimeout(timer);
    }

    attempts.current = 0;
    poll();
    const timer = setInterval(poll, 1200);

    return () => clearInterval(timer);
  }, [client, connected, state.updateError]);

  return connected;
}
