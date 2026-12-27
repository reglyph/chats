/** Calendar boundaries in message history. Use false to hide automatic date rows. */
export type DateSeparators = 'relative' | 'date' | false;
/** Entrance effect for new messages. Use false to turn it off. */
export type MessageAnimation = 'fade' | 'slide' | 'scale' | false;

/** Presentation settings inherited from the nearest ChatProvider or ChatContainer. */
export interface ChatSettings {
  /** BCP 47 locale used for dates, times and tooltips. Defaults to en-GB. */
  locale?: string;
  /** IANA time zone, or "default" for the client clock. */
  timeZone?: string;
  /** Defaults to relative dates such as Today and Yesterday. */
  dateSeparators?: DateSeparators;
  /** Defaults to fade. The standard stylesheet respects reduced motion. */
  messageAnimation?: MessageAnimation;
}
