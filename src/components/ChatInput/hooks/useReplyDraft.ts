import * as React from 'react';
import { useLayout } from '../../../shared/hooks/useLayout.js';
import { Replies, type Selection } from '../../../shared/quotes/replies.js';
import type { Quote } from '../../../types/quote.js';

export function useReplyDraft(
  field: React.RefObject<HTMLTextAreaElement | null>,
  {
    controlled,
    hidden,
    locked,
    keyboard,
  }: {
    controlled: boolean;
    hidden?: boolean;
    locked: boolean;
    keyboard: boolean;
  },
) {
  const scope = React.useContext(Replies);
  const register = scope?.register;
  const [selection, setSelection] = React.useState<Selection>();

  if (controlled && selection) setSelection(undefined);
  else if (selection?.reconnect && scope) {
    // A keyed replacement in one commit must not inherit another list's selection.
    if (!scope.lists.length && selection.list !== null)
      setSelection({ ...selection, list: null });
    if (scope.lists.length === 1 && selection.list === null)
      setSelection({ ...selection, list: scope.lists[0].instance });
  }

  useLayout(() => {
    const node = field.current;

    if (!register || hidden || !node) return;

    return register({
      field: node,
      keyboard: keyboard ? node : undefined,
      locked,
      select: controlled ? undefined : setSelection,
    });
  }, [register, field, hidden, keyboard, locked, controlled]);

  // Explicit reply selection can move the input when its preview is inserted.
  // Leave the opt-in autofocus path and the history scroll position untouched.
  useLayout(() => {
    const node = field.current;

    if (selection && node?.matches(':focus')) {
      node.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }
  }, [field, selection]);

  const source = scope?.lists.find((list) => list.instance === selection?.list);
  const quote = React.useMemo<Quote | undefined>(
    () =>
      selection &&
      (source?.resolve(selection) ?? {
        id: selection.id,
        state: 'unavailable',
      }),
    [selection, source],
  );

  return {
    quote,
    // A replacement reply has its own source even if the row ID matches.
    clear: () =>
      setSelection((current) =>
        current?.source === selection?.source ? undefined : current,
      ),
    hasHistory: !!scope?.lists.length,
  };
}
