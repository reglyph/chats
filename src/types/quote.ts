export type Quote =
  | { id: string; state: 'available'; author: string; excerpt: string }
  | { id: string; state: 'unavailable' };
