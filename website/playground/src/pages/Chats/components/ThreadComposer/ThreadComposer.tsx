import { useState } from 'react';
import { ChatInput } from '@reglyph/chats';
import { type ThreadProps } from '../../types/thread';

export function ThreadComposer({
  config,
  layout,
  autoFocus,
  send,
}: Pick<ThreadProps, 'config' | 'layout' | 'autoFocus' | 'send'>) {
  const [draft, setDraft] = useState('');
  const props = layout.input({
    autoFocus,
    attachments: config.attachments,
    disabled: config.disabled,
    draft,
    setDraft,
    send: (payload) => {
      send(payload);
      setDraft('');
    },
    renderSendButton: ({ buttonProps, defaultNode }) =>
      buttonProps.disabled ? null : defaultNode,
  });
  return <ChatInput {...props} />;
}
