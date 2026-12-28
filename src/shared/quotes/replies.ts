import * as React from 'react';
import { visible } from '../focus/utils/visible.js';
import type { Quote } from '../../types/quote.js';

export interface Selection {
  list: string | null;
  id: string;
  reconnect: boolean;
  source: { name?: string; type: string; createdAt: string; author?: string };
}

interface History {
  instance: string;
  resolve: (selection: Selection) => Quote;
}

interface ReplyTarget {
  field: HTMLTextAreaElement;
  keyboard?: HTMLTextAreaElement;
  select?: (selection: Selection) => void;
  locked: boolean;
}

// Keep registrations independent so unmounting one field restores the others.
export function useReplyScope() {
  const [fields] = React.useState(
    () => new Map<HTMLTextAreaElement, ReplyTarget>(),
  );
  const preferred = React.useRef<HTMLTextAreaElement | null>(null);
  const [target, setTarget] = React.useState<ReplyTarget>();
  const register = React.useCallback(
    (entry: ReplyTarget) => {
      const { field } = entry;

      function refresh() {
        const shown = Array.from(fields.values()).filter(
          (item) =>
            visible(item.field) &&
            (item.field.disabled || !item.field.matches(':disabled')),
        );

        // Prefer the most recently focused editable field, then document order.
        shown.sort(
          (a, b) =>
            Number(a.locked) - Number(b.locked) ||
            Number(b.field === preferred.current) -
              Number(a.field === preferred.current) ||
            (a.field.compareDocumentPosition(b.field) &
            Node.DOCUMENT_POSITION_FOLLOWING
              ? -1
              : 1),
        );
        setTarget(shown[0]);
      }

      function focus() {
        preferred.current = field;
        refresh();
      }

      fields.set(field, entry);
      field.addEventListener('focus', focus);
      const view = field.ownerDocument.defaultView;

      view?.addEventListener('resize', refresh);

      if (field.matches(':focus')) focus();
      else refresh();

      const observer = new MutationObserver(refresh);

      for (
        let node: HTMLElement | null = field;
        node;
        node = node.parentElement
      ) {
        observer.observe(node, {
          attributeFilter: ['hidden', 'inert', 'class', 'style', 'disabled'],
        });
      }

      const resize =
        typeof ResizeObserver === 'undefined'
          ? undefined
          : new ResizeObserver(refresh);

      resize?.observe(field);

      return () => {
        resize?.disconnect();
        observer.disconnect();
        field.removeEventListener('focus', focus);
        view?.removeEventListener('resize', refresh);

        if (preferred.current === field) preferred.current = null;

        fields.delete(field);
        refresh();
      };
    },
    [fields],
  );

  // Only restore a selection across a loading gap for a single history.
  const [lists, setLists] = React.useState<History[]>([]);
  const registerList = React.useCallback((list: History) => {
    setLists((current) => [...current, list]);

    return () => setLists((current) => current.filter((item) => item !== list));
  }, []);

  return React.useMemo(
    () => ({ target, register, lists, registerList }),
    [target, register, lists, registerList],
  );
}

export const Replies = React.createContext<ReturnType<
  typeof useReplyScope
> | null>(null);
