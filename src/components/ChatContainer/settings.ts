import * as React from 'react';

export type DateSeparators = 'relative' | 'date' | false;
export type MessageAnimation = 'fade' | 'slide' | 'scale' | false;

export interface ChatSettings {
  /** IANA time zone, or "default" for the client clock. */
  timeZone?: string;
  dateSeparators?: DateSeparators;
  messageAnimation?: MessageAnimation;
}

export function createClock(zone: string) {
  const timeZone = zone === 'default' ? undefined : zone;
  const formatter = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-GB', { timeZone, ...options });
  const hm = { hour: '2-digit', minute: '2-digit', hour12: false } as const;
  const ymd = { day: 'numeric', month: 'short', year: 'numeric' } as const;
  const time = formatter(hm);
  const date = formatter(ymd);
  const tooltip = formatter({
    ...ymd,
    ...hm,
    second: '2-digit',
    timeZoneName: 'short',
  });
  const calendar = formatter({
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  // Use calendar dates in the configured zone. Subtracting a day from the
  // timestamp itself fails around daylight saving transitions.
  function day(value: number) {
    if (!Number.isFinite(value)) return NaN;
    const parts = calendar.formatToParts(value);
    const part = (type: string) =>
      Number(parts.find((p) => p.type === type)?.value);
    return Date.UTC(part('year'), part('month') - 1, part('day')) / 86400000;
  }
  function format(f: Intl.DateTimeFormat, iso: string) {
    const value = Date.parse(iso);
    return Number.isFinite(value) ? f.format(value) : iso;
  }
  return {
    zone,
    time: (iso: string) => format(time, iso),
    date: (iso: string) => format(date, iso),
    tooltip: (iso: string) => format(tooltip, iso),
    day: (iso: string) => day(Date.parse(iso)),
    today: () => day(Date.now()),
  };
}

export const defaults = {
  clock: createClock('default'),
  dateSeparators: 'relative' as DateSeparators,
  messageAnimation: 'fade' as MessageAnimation,
};
export const Settings = React.createContext(defaults);
const utc = createClock('UTC');
const skip = () => () => {};
const noDay = () => NaN;

export function useChatSettings() {
  const settings = React.useContext(Settings);
  // Hydrate the same calendar days even when the server and browser disagree.
  const clock = React.useSyncExternalStore(
    skip,
    () => settings.clock,
    () => (settings.clock === defaults.clock ? utc : settings.clock),
  );
  return clock === settings.clock ? settings : { ...settings, clock };
}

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
