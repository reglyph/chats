import * as React from 'react';
import {
  createClock,
  defaults,
  Settings,
  type ChatSettings,
} from './settings.js';

export interface ChatProviderProps extends ChatSettings {
  children?: React.ReactNode;
}

/** Scope formatting and presentation to one subtree, without global state. */
export function ChatProvider({
  timeZone,
  dateSeparators,
  messageAnimation,
  children,
}: ChatProviderProps) {
  const parent = React.useContext(Settings);
  const clock = React.useMemo(() => {
    if (timeZone === undefined || timeZone === parent.clock.zone)
      return parent.clock;
    if (timeZone === 'default') return defaults.clock;
    try {
      return createClock(timeZone);
    } catch (error) {
      if (error instanceof RangeError) return defaults.clock;
      throw error;
    }
  }, [timeZone, parent.clock]);
  const settings = React.useMemo(
    () => ({
      clock,
      dateSeparators: dateSeparators ?? parent.dateSeparators,
      messageAnimation: messageAnimation ?? parent.messageAnimation,
    }),
    [clock, dateSeparators, messageAnimation, parent],
  );
  return <Settings.Provider value={settings}>{children}</Settings.Provider>;
}
