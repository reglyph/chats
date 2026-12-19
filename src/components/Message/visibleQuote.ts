import type { Quote } from './types/content.js';

// A host may revoke access by spreading a previously available quote.
export function visibleQuote(quote: Quote): Quote {
  return quote.state === 'unavailable'
    ? { id: quote.id, state: 'unavailable' }
    : quote;
}
