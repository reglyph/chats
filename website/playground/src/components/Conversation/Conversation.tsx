import { useState, type ReactElement, type ReactNode } from 'react';
import type {
  ChatAccent,
  ChatTheme,
  ChatInputProps,
  MessageListProps,
  SendPayload,
} from '@reglyph/chats';
import '@reglyph/chats/styles.css';

interface PreviewProps extends Pick<
  MessageListProps,
  'messages' | 'formatTime' | 'renderBody' | 'renderMeta'
> {
  theme: ChatTheme;
  accent: ChatAccent;
  radius: string;
  avatar: string;
  settings: ReactNode;
  disabled: boolean;
  renderSendButton?: ChatInputProps['renderSendButton'];
}

export interface ChatBindings extends PreviewProps {
  draft: string;
  error: string;
  setDraft: ChatInputProps['onValueChange'];
  send: ChatInputProps['onSend'];
}

interface ConversationProps extends PreviewProps {
  commit: (draft: SendPayload) => boolean;
  renderChat: (bindings: ChatBindings) => ReactElement;
}

export function Conversation({
  renderChat,
  commit,
  ...bindings
}: ConversationProps) {
  const composer = useComposer(commit);
  return renderChat({ ...bindings, ...composer });
}

function useComposer(commit: ConversationProps['commit']) {
  const [draft, setText] = useState('');
  const [error, setError] = useState('');

  function setDraft(value: string) {
    setText(value);
    setError('');
  }

  function send(payload: SendPayload) {
    const accepted = commit(payload);
    if (accepted) setDraft('');
    else setError('Could not send. Try again.');
    return accepted;
  }

  return { draft, setDraft, send, error };
}
