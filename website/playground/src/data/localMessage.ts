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
