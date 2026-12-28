/** A reference to an original message. An unavailable quote in the composer blocks sending. */
export type Quote =
  | { id: string; state: 'available'; author: string; excerpt: string }
  | { id: string; state: 'unavailable' };
