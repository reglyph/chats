import * as React from 'react';
import { Message } from '../../../Message/index.js';
import { excerpt } from '../../../../shared/quotes/excerpt.js';
import { message as bubble } from '../../../../shared/bem/blocks/message.js';
import { ReplyButton } from '../ReplyButton/ReplyButton.js';
import { ReplyActions, replyable } from '../../hooks/useReplies.js';
import type { ChatMessage } from '../../types/common.js';
import type { Renderers } from '../../types/renderers.js';

interface Props {
  message: ChatMessage;
  options: Renderers;
  bodyId: string;
  formatted: React.ReactNode;
  children: React.ReactNode;
}

// A pending composer only changes the reply action, not the timestamp or body.
export function HistoryMeta({
  message,
  options,
  bodyId,
  formatted,
  children,
}: Props) {
  const actions = React.useContext(ReplyActions);
  const { labels, renderReplyButton, canReply } = options;
  const { author, type, createdAt } = message;

  function replyButton() {
    if (!actions || !replyable(message) || canReply?.(message) === false)
      return null;

    const files = message.text.trim() ? '' : excerpt('', message);
    const contextId = bodyId + '-context';
    const buttonProps = {
      'type': 'button' as const,
      'data-rg-reply': '',
      'disabled': actions.disabled,
      'tabIndex': actions.skipReplies ? -1 : undefined,
      'className': bubble('reply'),
      'title': labels.reply,
      'aria-label': labels.reply,
      'aria-describedby':
        files || message.text.trim() ? `${contextId} ${bodyId}` : contextId,
      'onClick': (event: React.MouseEvent<HTMLButtonElement>) =>
        actions.onReply(message, event),
    };
    const defaultNode = <ReplyButton {...buttonProps} />;
    const button = renderReplyButton
      ? renderReplyButton({ message, buttonProps, defaultNode })
      : defaultNode;

    if (!button) return button;

    return (
      <>
        <span id={contextId} hidden>
          {author?.name || (type === 'outgoing' ? labels.you : '')}{' '}
          {typeof formatted === 'string' || typeof formatted === 'number'
            ? formatted
            : createdAt}
        </span>
        {files && (
          <span id={bodyId} hidden>
            {files}
          </span>
        )}
        {button}
      </>
    );
  }

  const reply = replyButton();

  if ((children == null || children === false) && !reply) return null;

  return (
    <Message.Meta>
      {children}
      {reply}
    </Message.Meta>
  );
}
