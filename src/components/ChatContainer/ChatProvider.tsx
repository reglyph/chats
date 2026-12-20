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
  locale,
  timeZone,
  dateSeparators,
  messageAnimation,
  children,
}: ChatProviderProps) {
  const parent = React.useContext(Settings);
  const clock = React.useMemo(() => {
    const zone = timeZone ?? parent.clock.zone;
    let language = parent.clock.locale;
    if (locale) {
      try {
        language = Intl.getCanonicalLocales(locale)[0] ?? language;
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
      }
    }
    if (zone === parent.clock.zone && language === parent.clock.locale)
      return parent.clock;
    if (zone === 'default' && language === defaults.clock.locale)
      return defaults.clock;
    try {
      return createClock(zone, language);
    } catch (error) {
      if (error instanceof RangeError) return createClock('default', language);
      throw error;
    }
  }, [timeZone, locale, parent.clock]);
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
