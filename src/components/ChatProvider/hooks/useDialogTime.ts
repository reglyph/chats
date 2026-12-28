import * as React from 'react';
import { useToday } from './useToday.js';
import { useChatSettings } from './useChatSettings.js';

/** Show a time for today's conversations and a date for earlier ones. */
export function useDialogTime() {
  const { clock } = useChatSettings();
  const today = useToday(true);

  return React.useCallback(
    (iso: string) =>
      clock.day(iso) === today ? clock.time(iso) : clock.date(iso),
    [clock, today],
  );
}
