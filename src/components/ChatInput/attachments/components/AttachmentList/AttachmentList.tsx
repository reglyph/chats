import * as React from 'react';
import { formatFileSize as defaultSize } from '../../../../../shared/attachments/utils/file.js';
import type { DraftAttachment } from '../../../../../types/draft.js';
import { chatInput } from '../../../chat-input/chat-input.js';
import { useComposerContext } from '../../../contexts/ComposerContext.js';
import type { ChatInputProps } from '../../../types/common.js';
import { AttachmentPreview } from '../AttachmentPreview/AttachmentPreview.js';

interface AttachmentListProps {
  drafts: readonly DraftAttachment[];
  local?: readonly File[];
  onRemove?: (index: number) => void;
  onRetry?: (index: number) => void;
  trustedAttachmentOrigins?: readonly string[];
  formatFileSize?: (bytes: number) => string;
  render?: ChatInputProps['renderAttachment'];
}

export const AttachmentList = React.memo(function AttachmentList({
  drafts,
  local,
  onRemove,
  onRetry,
  trustedAttachmentOrigins,
  formatFileSize = defaultSize,
  render,
}: AttachmentListProps) {
  const { field, fileId, labels, locked } = useComposerContext();

  if (!drafts.length) return null;

  const multiple = drafts.length > 1;

  function action(
    handler: ((index: number) => void) | undefined,
    index: number,
  ) {
    if (!handler) return;

    return () => {
      field.current?.focus({ preventScroll: true });
      handler(index);
    };
  }

  return (
    <div className={chatInput('tray', { multiple })} id={fileId}>
      {drafts.map((draft, index) => (
        <AttachmentPreview
          key={
            draft.state === 'ready'
              ? 'file-' + draft.file.id + '-' + index
              : index
          }
          id={fileId + '-' + index}
          attachment={draft}
          localFile={local?.[index]}
          labels={labels}
          multiple={multiple}
          disabled={locked}
          onRetry={action(onRetry, index)}
          onRemove={action(onRemove, index)}
          trustedAttachmentOrigins={trustedAttachmentOrigins}
          formatFileSize={formatFileSize}
          render={render}
        />
      ))}
    </div>
  );
});
