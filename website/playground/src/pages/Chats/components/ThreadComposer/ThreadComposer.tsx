import { useState } from 'react';
import {
  ChatInput,
  type SendPayload,
  type SendButtonRenderProps,
} from '@reglyph/chats';
import { type ThreadProps } from '../../types/thread';

export function ThreadComposer({
  config,
  layout,
  autoFocus,
  send,
}: Pick<ThreadProps, 'config' | 'layout' | 'autoFocus' | 'send'>) {
  const composer = useThreadDraft(send);
  const props = layout.input({
    autoFocus,
    attachments: config.attachments,
    disabled: config.disabled,
    ...composer,
    renderSendButton,
  });
  return <ChatInput {...props} />;
}

function useThreadDraft(commit: ThreadProps['send']) {
  const [draft, setDraft] = useState('');

  function send(payload: SendPayload) {
    commit(payload);
    setDraft('');
  }

  return { draft, setDraft, send };
}

function renderSendButton({ buttonProps, defaultNode }: SendButtonRenderProps) {
  return buttonProps.disabled ? null : defaultNode;
}
