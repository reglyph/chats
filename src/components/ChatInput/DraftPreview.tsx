import * as React from 'react';
import { isSafeAttachmentUrl } from '../Message/attachmentUrl.js';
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

function Thumbnail({ src }: { src: string }) {
  const [failed, setFailed] = React.useState(false);
  if (failed) return null;
  return (
    <img
      className={chatInput('thumbnail')}
      src={src}
      width="40"
      height="40"
      alt=""
      onError={() => setFailed(true)}
    />
  );
}

interface AttachmentPreviewProps extends PreviewProps {
  attachment: DraftAttachment;
  onRetry?: () => void;
  formatFileSize: (bytes: number) => string;
  trustedAttachmentOrigins?: readonly string[];
  render?: ChatInputProps['renderAttachment'];
}

export function AttachmentPreview({
  id,
  attachment: draft,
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
  const defaultNode = (
    <>
      {src && <Thumbnail key={src} src={src} />}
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
    <div className={chatInput('preview')}>
      <div
        id={id}
        role={failed ? 'alert' : 'status'}
        className={chatInput('attachment')}
      >
        {render ? render({ attachment, defaultNode }) : defaultNode}
      </div>
      {failed && attachment.retryable !== false && onRetry && (
        <button
          type="button"
          className={chatInput('retry')}
          disabled={disabled}
          onClick={onRetry}
        >
          {labels.retryUpload}
        </button>
      )}
      <RemoveButton
        label={labels.removeAttachment}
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
