import { chatInput } from '../../../chat-input/chat-input.js';
import type { PreviewProps } from '../../../types/preview.js';
import type { ChatInputProps } from '../../../types/common.js';
import { RemoveButton } from '../../../components/RemoveButton/RemoveButton.js';
import * as React from 'react';
import {
  FileBadge,
  isSafeAttachmentUrl,
} from '../../../../../shared/attachments/index.js';
import type { DraftAttachment } from '../../../../../types/draft.js';
import { Thumbnail } from '../Thumbnail/Thumbnail.js';

interface AttachmentPreviewProps extends PreviewProps {
  attachment: DraftAttachment;
  localFile?: File;
  multiple: boolean;
  onRetry?: () => void;
  formatFileSize: (bytes: number) => string;
  trustedAttachmentOrigins?: readonly string[];
  render?: ChatInputProps['renderAttachment'];
}

export function AttachmentPreview({
  id,
  attachment: draft,
  localFile,
  multiple,
  labels,
  render,
  disabled,
  onRemove,
  onRetry,
  formatFileSize,
  trustedAttachmentOrigins,
}: AttachmentPreviewProps) {
  const attachment = safePreview(draft, trustedAttachmentOrigins);
  const file = attachment.state === 'ready' ? attachment.file : undefined;
  const name =
    attachment.state === 'ready' ? attachment.file.name : attachment.name;
  const src =
    attachment.state !== 'ready'
      ? attachment.previewUrl
      : file?.kind === 'image' && file.url;
  const failed = attachment.state === 'failed';
  const source =
    file?.kind === 'image' && localFile ? localFile : src || undefined;
  const [broken, setBroken] = React.useState<string | File>();
  const thumbnail = source && source !== broken && !failed;
  const defaultNode = (
    <>
      {thumbnail ? (
        <Thumbnail
          src={src || undefined}
          file={localFile}
          onError={() => setBroken(source)}
        />
      ) : (
        <FileBadge name={name} />
      )}
      <div className={chatInput('details')}>
        <strong className={chatInput('summary')} title={name} dir="auto">
          {name}
        </strong>
        {file && <span>{formatFileSize(file.size)} · </span>}
        {failed ? (
          <span className={chatInput('error')}>{attachment.error}</span>
        ) : file ? (
          labels.ready
        ) : (
          labels.uploading
        )}
      </div>
    </>
  );

  return (
    <div
      className={chatInput('preview', {
        photo: !!thumbnail && multiple,
        failed,
        uploading: draft.state === 'uploading',
      })}
      title={file ? name + ' · ' + formatFileSize(file.size) : name}
    >
      <div
        id={id}
        tabIndex={failed && multiple ? -1 : undefined}
        role={failed ? (multiple ? undefined : 'alert') : 'status'}
        className={chatInput('attachment')}
      >
        {render ? render({ attachment, defaultNode }) : defaultNode}
      </div>
      {failed && attachment.retryable !== false && onRetry && (
        <button
          type="button"
          className={chatInput('retry')}
          aria-label={multiple ? labels.retryUpload + ' ' + name : undefined}
          disabled={disabled}
          onClick={onRetry}
        >
          {labels.retryUpload}
        </button>
      )}
      <RemoveButton
        label={
          multiple
            ? labels.removeAttachment + ' ' + name
            : labels.removeAttachment
        }
        disabled={disabled}
        onRemove={onRemove}
      />
    </div>
  );
}

function safePreview(
  draft: DraftAttachment,
  origins?: readonly string[],
): DraftAttachment {
  if (draft.state === 'ready') {
    const { file } = draft;

    if (file.url && !isSafeAttachmentUrl(file.url, origins))
      return { ...draft, file: { ...file, url: undefined } };
  } else if (
    draft.previewUrl &&
    !isSafeAttachmentUrl(draft.previewUrl, origins)
  ) {
    return { ...draft, previewUrl: undefined };
  }

  return draft;
}
