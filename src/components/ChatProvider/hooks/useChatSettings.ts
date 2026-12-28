import * as React from 'react';
import { Settings } from '../contexts/ChatSettingsContext.js';
import { createClock } from '../utils/createClock.js';

type Clock = ReturnType<typeof createClock>;
const serverClocks = new WeakMap<Clock, Clock>();

function serverClock(clock: Clock) {
  if (clock.zone !== 'default') return clock;

  const saved = serverClocks.get(clock);

  if (saved) return saved;

  const utc = createClock('UTC', clock.locale);

  serverClocks.set(clock, utc);

  return utc;
}

export const skip = () => () => {};

export function useChatSettings() {
  const settings = React.useContext(Settings);
  // Hydrate the same calendar days even when the server and browser disagree.
  const clock = React.useSyncExternalStore(
    skip,
    () => settings.clock,
    () => serverClock(settings.clock),
  );

  return clock === settings.clock ? settings : { ...settings, clock };
}
