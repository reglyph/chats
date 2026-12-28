import * as React from 'react';
import { AttachmentList } from './attachments/components/AttachmentList/AttachmentList.js';
import { FilePicker } from './attachments/components/FilePicker/FilePicker.js';
import { ComposerError } from './components/ComposerError/ComposerError.js';
import { ComposerField } from './components/ComposerField/ComposerField.js';
import { ComposerRoot } from './components/ComposerRoot/ComposerRoot.js';
import { ReplyPreview } from './components/ReplyPreview/ReplyPreview.js';
import { SendButton } from './components/SendButton/SendButton.js';
import { useComposer } from './hooks/useComposer.js';
import type { ChatInputProps, ChatInputComponent } from './types/common.js';

export const ChatInput = React.forwardRef<HTMLTextAreaElement, ChatInputProps>(
  (
    {
      renderReply,
      renderAttachment,
      renderAttachButton,
      renderSendButton,
      sendLabel,
      onRetryUpload,
      trustedAttachmentOrigins,
      formatFileSize,
      ...props
    },
    ref,
  ) => {
    const { root, field, reply, files, send, canSend, error } = useComposer(
      props,
      ref,
    );

    return (
      <ComposerRoot {...root}>
        {reply.quote && (
          <ReplyPreview
            replyTo={reply.quote}
            onRemove={reply.remove}
            render={renderReply}
          />
        )}
        <AttachmentList
          drafts={files.drafts}
          local={files.local}
          onRetry={onRetryUpload}
          onRemove={files.remove}
          trustedAttachmentOrigins={trustedAttachmentOrigins}
          formatFileSize={formatFileSize}
          render={renderAttachment}
        />
        {files.picker && (
          <FilePicker
            policy={files.picker}
            multiple={files.multiple}
            onSelect={files.select}
            replace={!!props.attachment && !files.multiple}
            render={renderAttachButton}
          />
        )}
        <ComposerField {...field} />
        <SendButton
          label={sendLabel}
          disabled={!canSend}
          onSend={send}
          render={renderSendButton}
        />
        {error && <ComposerError error={error} />}
      </ComposerRoot>
    );
  },
) as ChatInputComponent;

ChatInput.displayName = 'ChatInput';
