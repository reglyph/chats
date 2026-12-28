import * as React from 'react';
import { Settings } from '../contexts/ChatSettingsContext.js';
import { skip } from './useChatSettings.js';

// The server snapshot must compare equal across reads during hydration.
const noDay = () => Number.NEGATIVE_INFINITY;

// Check at minute boundaries and after tab suspension. React only needs to
// re-render a relative separator when the local calendar day actually changes.
function watchDay(update: () => void) {
  let timer: ReturnType<typeof setTimeout>;

  function schedule() {
    timer = setTimeout(
      () => {
        update();
        schedule();
      },
      60000 - (Date.now() % 60000),
    );
  }

  schedule();
  document.addEventListener('visibilitychange', update);

  return () => {
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', update);
  };
}

export function useToday(relative: boolean) {
  const { clock } = React.useContext(Settings);

  return React.useSyncExternalStore(
    relative ? watchDay : skip,
    relative ? clock.today : noDay,
    noDay,
  );
}
