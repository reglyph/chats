export type DateSeparators = 'relative' | 'date' | false;
export type MessageAnimation = 'fade' | 'slide' | 'scale' | false;

export interface ChatSettings {
  /** BCP 47 locale used for dates, times and tooltips. Defaults to en-GB. */
  locale?: string;
  /** IANA time zone, or "default" for the client clock. */
  timeZone?: string;
  dateSeparators?: DateSeparators;
  messageAnimation?: MessageAnimation;
}
