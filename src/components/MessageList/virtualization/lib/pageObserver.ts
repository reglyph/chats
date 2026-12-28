import { messageList } from '../../message-list/message-list.js';

type Update = (entry?: IntersectionObserverEntry) => void;

// A list shares one observer across all page slots, including after prepends.
export function createPageObserver() {
  const entries = new Map<Element, Update>();
  let observer: IntersectionObserver | undefined;

  return (node: HTMLElement, update: Update) => {
    if (typeof IntersectionObserver === 'undefined') {
      update();

      return;
    }

    observer ??= new IntersectionObserver(
      (changes) => {
        for (const entry of changes) entries.get(entry.target)?.(entry);
      },
      { root: node.closest('.' + messageList()), rootMargin: '800px 0px' },
    );
    entries.set(node, update);
    observer.observe(node);

    return () => {
      entries.delete(node);
      observer?.unobserve(node);

      if (!entries.size) {
        observer?.disconnect();
        observer = undefined;
      }
    };
  };
}
