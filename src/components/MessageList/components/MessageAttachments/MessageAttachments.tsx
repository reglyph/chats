import * as React from 'react';
import { ChatPopup as Popup } from '../../../ChatPopup/index.js';
import type {
  ChatMessage,
  MessageListLabels,
  MessageListProps,
} from '../../types/common.js';
import type { Attachment } from '../../../../types/index.js';
import { Download } from './components/Download/Download.js';
import { AttachmentCard } from './components/AttachmentCard/AttachmentCard.js';
import { message as bubble } from '../../../../shared/bem/blocks/message.js';
import { mosaic } from './utils/mosaic.js';

interface Props {
  message: ChatMessage;
  labels: Required<MessageListLabels>;
  formatFileSize: (bytes: number) => string;
  render?: MessageListProps['renderAttachment'];
}

export function MessageAttachments({
  message,
  labels,
  formatFileSize,
  render,
}: Props) {
  const files =
    message.attachments ?? (message.attachment ? [message.attachment] : []);
  const [dimensions, setDimensions] = React.useState(new Map<string, number>());
  const [preview, setPreview] = React.useState<{
    id: string;
    anchor: HTMLElement;
  }>();
  const images = files.filter(
    (file) =>
      file.kind === 'image' && file.url && dimensions.get(file.url) !== 0,
  );
  const documents = files.filter((file) => !images.includes(file));
  const tiles = images
    .map((file) => ({ file, node: custom(file, photo(file)) }))
    .filter(({ node }) => node != null && typeof node !== 'boolean');
  const photos = tiles.map(({ file }) => file);
  const selected = photos.findIndex((photo) => photo.id === preview?.id);
  const active = photos[selected];
  if (preview && !active) setPreview(undefined);
  const album = photos.length > 1;
  const layout = album
    ? mosaic(photos.map((file) => dimensions.get(file.url!) ?? 1))
    : undefined;

  function custom(attachment: Attachment, defaultNode: React.ReactNode) {
    return render ? render({ message, attachment, defaultNode }) : defaultNode;
  }

  function show(offset: number) {
    if (!preview) return;
    const index = (selected + offset + photos.length) % photos.length;
    setPreview({ ...preview, id: photos[index].id });
  }

  function photo(file: Attachment) {
    const size = formatFileSize(file.size);
    return (
      <>
        <a
          href={file.url}
          target="_blank"
          rel="noopener noreferrer"
          className={bubble('photo')}
          title={file.name + ' · ' + size}
          aria-label={labels.openFile + ' ' + file.name}
          aria-haspopup="dialog"
          onClick={(event) => {
            if (
              event.ctrlKey ||
              event.metaKey ||
              event.shiftKey ||
              event.altKey
            )
              return;
            event.preventDefault();
            setPreview({ id: file.id, anchor: event.currentTarget });
          }}
        >
          <img
            className={bubble('preview')}
            width="320"
            height="240"
            src={file.url}
            alt={file.alt || file.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onLoad={({ currentTarget: img }) => {
              if (img.naturalHeight) {
                const ratio = img.naturalWidth / img.naturalHeight;
                setDimensions((prev) => new Map(prev).set(file.url!, ratio));
              }
            }}
            onError={() =>
              setDimensions((prev) => new Map(prev).set(file.url!, 0))
            }
          />
        </a>
        {images.length === 1 && (
          <div className={bubble('image-info')}>
            <bdi title={file.name}>{file.name}</bdi>
            <span>{size}</span>
            <Download file={file} label={labels.downloadFile} />
          </div>
        )}
      </>
    );
  }

  return (
    <>
      {photos.length > 0 && (
        <div className={bubble('media', { album })} style={layout?.style}>
          {tiles.map(({ file, node }, index) => (
            <div
              key={file.id}
              className={bubble('tile')}
              style={layout?.cells[index]}
            >
              {node}
            </div>
          ))}
        </div>
      )}
      {documents.map((file) => (
        <React.Fragment key={file.id}>
          {custom(
            file,
            <>
              {file.url && dimensions.get(file.url) === 0 && (
                <span>{labels.previewUnavailable}</span>
              )}
              <AttachmentCard
                file={file}
                size={formatFileSize(file.size)}
                openLabel={labels.openFile}
                unavailable={labels.fileUnavailable}
                downloadLabel={labels.downloadFile}
              />
            </>,
          )}
        </React.Fragment>
      ))}
      {preview && active && (
        <Popup
          className={bubble('viewer')}
          anchor={preview.anchor}
          placement="over"
          aria-label={active.name}
          dismiss={() => setPreview(undefined)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
              event.preventDefault();
              show(event.key === 'ArrowLeft' ? -1 : 1);
            }
          }}
        >
          <div className={bubble('image-info')} aria-live="polite">
            <bdi title={active.name}>{active.name}</bdi>
            <span>{formatFileSize(active.size)}</span>
            <Download file={active} label={labels.downloadFile} />
            <button
              type="button"
              aria-label={labels.closePreview}
              title={labels.closePreview}
              onClick={() => {
                setPreview(undefined);
                preview.anchor.focus({ preventScroll: true });
              }}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="m5 5 10 10M5 15 15 5" />
              </svg>
            </button>
          </div>
          <img
            className={bubble('full')}
            width="640"
            height="480"
            src={active.url}
            alt={active.alt || active.name}
            referrerPolicy="no-referrer"
          />
          {album && (
            <div className={bubble('navigation')} dir="ltr">
              <button
                type="button"
                aria-label={labels.previousImage}
                title={labels.previousImage}
                onClick={() => show(-1)}
              >
                ‹
              </button>
              <span aria-live="polite">
                {selected + 1} / {photos.length}
              </span>
              <button
                type="button"
                aria-label={labels.nextImage}
                title={labels.nextImage}
                onClick={() => show(1)}
              >
                ›
              </button>
            </div>
          )}
        </Popup>
      )}
    </>
  );
}
