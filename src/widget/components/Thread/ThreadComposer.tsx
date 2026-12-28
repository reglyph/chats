import { memo, useMemo, type RefObject } from 'react';
import { ChatInput, type ChatInputProps } from '../../../index.js';
import type { ChatClient, Conversation } from '../../../client/index.js';
import type { WidgetLabels } from '../../types/common.js';
import { composerLabels } from '../../constants/labels.js';
import { displayQuote } from './messages.js';

interface Props extends Pick<
  Conversation,
  'draft' | 'replyTo' | 'attachments' | 'filePolicy'
> {
  client: ChatClient;
  labels: Required<WidgetLabels>;
  viewer: string;
  editor: RefObject<HTMLTextAreaElement>;
  disabled: boolean;
}

export const ThreadComposer = memo(function ThreadComposer({
  client,
  labels,
  viewer,
  editor,
  draft,
  replyTo,
  attachments,
  filePolicy,
  disabled,
}: Props) {
  const inputLabels = useMemo(() => composerLabels(labels), [labels]);
  const quote = useMemo(
    () => displayQuote(replyTo, viewer, labels),
    [replyTo, viewer, labels],
  );
  const policy = useMemo(
    () => filePolicy && { maxFiles: 1, ...filePolicy },
    [filePolicy],
  );
  const multiple = (policy?.maxFiles ?? 1) > 1;
  const drafts = useMemo(
    () =>
      attachments?.map((draft) =>
        draft.state === 'failed'
          ? {
              ...draft,
              error: draft.retryable ? labels.uploadFailed : labels.invalidFile,
            }
          : draft,
      ) ?? [],
    [attachments, labels],
  );
  const actions = useMemo(
    () =>
      ({
        onValueChange: (value) => client.setDraft(value),
        onSend: (payload) => client.commit(payload),
        onClearReply: () => client.setReply(),
        onFileSelect:
          policy && !multiple
            ? (file) => void client.selectFile(file)
            : undefined,
        onFilesSelect: multiple
          ? (files) => void client.selectFiles(files)
          : undefined,
        onRemoveAttachment: (index) => client.removeAttachment(index),
        onRetryUpload: (index) => void client.retryUpload(undefined, index),
      }) satisfies Partial<ChatInputProps>,
    [client, policy, multiple],
  );

  return (
    <ChatInput
      {...actions}
      ref={editor}
      part="input"
      aria-label={labels.input}
      placeholder={drafts.length ? labels.caption : labels.placeholder}
      sendLabel={labels.send}
      labels={inputLabels}
      value={draft}
      disabled={disabled}
      maxLength={4000}
      replyTo={quote}
      withAttachments={!!policy}
      filePolicy={policy}
      attachment={multiple ? undefined : drafts[0]}
      attachments={multiple ? drafts : undefined}
    />
  );
});
