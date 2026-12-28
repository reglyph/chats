import { useState } from 'react';
import type { SendPayload } from '../../ChatInput/index.js';
import type { ChatMessage } from '../../MessageList/index.js';

export function useConversation(initial: ChatMessage[]) {
  const [messages, setMessages] = useState(initial);
  const [payload, setPayload] = useState<SendPayload>();

  function sendMessage(draft: SendPayload) {
    const saved = saveMessage(draft, messages);

    setMessages((current) => [...current, saved]);
    setPayload(draft);
  }

  return { messages, sendMessage, payload };
}

// Simulate the confirmed row returned by the API.
function saveMessage(
  { text, replyToId }: SendPayload,
  history: ChatMessage[],
): ChatMessage {
  const original = history.find((row) => row.id === replyToId);

  return {
    id: String(history.length + 1),
    type: 'outgoing',
    text,
    createdAt: new Date().toISOString(),
    replyTo: original && {
      state: 'available',
      id: original.id,
      author:
        original.author?.name ??
        (original.type === 'outgoing' ? 'You' : 'Support'),
      excerpt: original.text,
    },
  };
}
