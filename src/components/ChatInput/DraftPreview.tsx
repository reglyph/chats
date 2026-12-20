import * as React from 'react';
import { isSafeAttachmentUrl } from '../Message/attachmentUrl.js';
import { FileBadge } from '../Message/FileBadge.js';
import { visibleQuote } from '../Message/visibleQuote.js';
import type { DraftAttachment, Quote } from '../Message/index.js';
import { chatInput } from './chat-input/chat-input.js';
import type { ChatInputLabels, ChatInputProps } from './types/common.js';

interface PreviewProps {
  id: string;
  labels: ChatInputLabels;
  disabled: boolean;
  onRemove?: () => void;
}

function RemoveButton({
  label,
  disabled,
  onRemove,
}: Pick<PreviewProps, 'disabled' | 'onRemove'> & { label: string }) {
  if (!onRemove) return null;
  return (
    <button
      type="button"
      className={chatInput('remove')}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onRemove}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        aria-hidden="true"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      >
        <path d="m4 4 8 8m0-8-8 8" />
      </svg>
    </button>
  );
}

interface ReplyPreviewProps extends PreviewProps {
  replyTo: Quote;
  render?: ChatInputProps['renderReply'];
}

export function ReplyPreview({
  id,
  replyTo,
  labels,
  render,
  disabled,
  onRemove,
}: ReplyPreviewProps) {
  const defaultNode =
    replyTo.state === 'available' ? (
      <>
        <strong className={chatInput('summary')}>
          {labels.replyingTo(replyTo.author)}
        </strong>
        <span className={chatInput('summary')} dir="auto">
          {replyTo.excerpt}
        </span>
      </>
    ) : (
      labels.unavailable
    );

  return (
    <div className={chatInput('preview')}>
      <div id={id} role="status" className={chatInput('quote')}>
        {render
          ? render({ replyTo: visibleQuote(replyTo), defaultNode })
          : defaultNode}
      </div>
      <RemoveButton
        label={labels.cancelReply}
        disabled={disabled}
        onRemove={onRemove}
      />
    </div>
  );
}

function Thumbnail({
  src,
  file,
  onError,
}: {
  src?: string;
  file?: File;
  onError: () => void;
}) {
  const image = React.useRef<HTMLImageElement>(null);
  React.useEffect(() => {
    if (!file || !image.current || !URL.createObjectURL) return;
    const url = URL.createObjectURL(file);
    image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <img
      ref={image}
      className={chatInput('thumbnail')}
      src={src}
      width="40"
      height="40"
      alt=""
      referrerPolicy="no-referrer"
      onError={onError}
    />
  );
}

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
