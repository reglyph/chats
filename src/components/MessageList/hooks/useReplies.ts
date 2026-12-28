import * as React from 'react';
import { useLayout } from '../../../shared/hooks/useLayout.js';
import { Replies, type Selection } from '../../../shared/quotes/replies.js';
import { visible } from '../../../shared/focus/utils/visible.js';
import { excerpt } from '../../../shared/quotes/excerpt.js';
import type { Quote } from '../../../types/quote.js';
import type { ChatMessage, MessageListProps } from '../types/common.js';

export interface ReplyActions {
  onReply: (
    message: ChatMessage,
    event: React.MouseEvent<HTMLButtonElement>,
  ) => void;
  disabled: boolean;
  skipReplies: boolean;
}

export const ReplyActions = React.createContext<ReplyActions | null>(null);

export function replyable(message: ChatMessage) {
  const { type, delivery, unavailable } = message;

  return (
    type !== 'system' &&
    !unavailable &&
    delivery !== 'sending' &&
    delivery !== 'failed' &&
    delivery !== 'unknown'
  );
}

// Compare instants only for zoned ISO timestamps. Date.parse drops digits
// beyond milliseconds, so keep the fractional part at the server's precision.
function sameTime(a: string, b: string) {
  if (a === b) return true;

  const zoned =
    /^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.(\d+))?)?(?:Z|[+-]\d\d:?\d\d)$/i;
  const left = zoned.exec(a);
  const right = zoned.exec(b);

  return (
    !!left &&
    !!right &&
    Date.parse(a) === Date.parse(b) &&
    (left[1] ?? '').replace(/0+$/, '') === (right[1] ?? '').replace(/0+$/, '')
  );
}

export function useReplies({
  messages,
  withReplies,
  onReply,
  onBeforeReply,
  canReply,
  id: name,
}: MessageListProps) {
  const instance = React.useId();
  const scope = React.useContext(Replies);
  const register = scope?.registerList;
  const sole = scope?.lists.length === 1;
  // An existing onReply callback owns selection and may map row IDs to server IDs.
  const target = scope?.target;
  const select = onReply ? undefined : target?.select;
  const field = target?.field;
  // Hosts handling their own replies still own a list slot, but no built-in
  // selection can follow their rows. Do not wake every draft on each poll.
  const sources = withReplies === false || onReply ? undefined : messages;

  // Each draft resolves its own selection, even when another input is active
  // or the original row has been virtualized out of the DOM.
  useLayout(() => {
    if (!register) return;

    function resolve({ id, source }: Selection): Quote {
      const row = sources?.find((message) => message.id === id);

      if (
        !row ||
        source.name !== name ||
        !sameTime(source.createdAt, row.createdAt) ||
        source.type !== row.type ||
        source.author !== row.author?.id ||
        !replyable(row) ||
        canReply?.(row) === false
      )
        return { id, state: 'unavailable' };

      return {
        id: row.id,
        state: 'available',
        author: row.author?.name ?? '',
        excerpt: excerpt(row.text, row),
      };
    }

    return register({ instance, resolve });
  }, [register, instance, name, sources, canReply]);

  const disabled = !!select && !!target?.locked;
  const skipReplies = !!target?.keyboard;

  return React.useMemo<ReplyActions | null>(() => {
    if (withReplies === false || (!select && !onReply)) return null;

    return {
      disabled,
      skipReplies,
      onReply(message, event) {
        const { id, createdAt, type, author } = message;

        if (disabled || event.defaultPrevented) return;

        onBeforeReply?.(id, event);

        if (event.defaultPrevented) return;
        if (onReply) return onReply(id);
        if (
          !select ||
          !field ||
          field.matches(':disabled') ||
          field.readOnly ||
          !visible(field)
        )
          return;

        select({
          list: instance,
          id,
          reconnect: sole,
          source: { name, createdAt, type, author: author?.id },
        });
        field.focus({ preventScroll: true });
      },
    };
  }, [
    instance,
    sole,
    name,
    field,
    select,
    onReply,
    onBeforeReply,
    withReplies,
    disabled,
    skipReplies,
  ]);
}
