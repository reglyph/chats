import { useEffect, useState } from 'react';
import {
  createLocalAttachment,
  type ChatMessage,
  type SendPayload,
} from '@reglyph/chats';

// Stand in for the API response in offline examples.
export function localMessage(
  { text, files, replyToId }: SendPayload,
  history: readonly ChatMessage[],
  contact: string,
): ChatMessage {
  const original =
    replyToId === undefined
      ? undefined
      : history.find((row) => row.id === replyToId);
  return {
    id: 'local-' + crypto.randomUUID(),
    type: 'outgoing',
    text,
    createdAt: new Date().toISOString(),
    attachments: files?.map(createLocalAttachment),
    replyTo:
      original && !original.unavailable
        ? {
            state: 'available',
            id: original.id,
            author:
              original.author?.name ??
              (original.type === 'outgoing' ? 'You' : contact),
            excerpt:
              original.text.trim() ||
              original.attachments?.map((file) => file.name).join(', ') ||
              original.attachment?.name ||
              '',
          }
        : undefined,
  };
}

export function useLocalMessage() {
  const [urls] = useState(() => new Set<string>());

  useEffect(() => {
    return function releasePreviews() {
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, [urls]);

  return function createMessage(
    payload: SendPayload,
    history: readonly ChatMessage[],
    contact: string,
  ) {
    const message = localMessage(payload, history, contact);
    for (const file of message.attachments ?? []) {
      if (file.url) urls.add(file.url);
    }
    return message;
  };
}
