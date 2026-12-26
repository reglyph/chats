import * as React from 'react';
import { message as bubble } from '../../../../../../shared/bem/blocks/message.js';
import type { Attachment } from '../../../../../../types/index.js';
import type { MessageListLabels } from '../../../../types/common.js';
import { Download } from '../Download/Download.js';
import { ChatPopup as Popup } from '../../../../../ChatPopup/index.js';
import { OpenPhoto, type Preview } from './OpenPhoto.js';

interface PhotoViewerProps {
  photos: readonly Attachment[];
  labels: Required<MessageListLabels>;
  formatFileSize: (bytes: number) => string;
  children: React.ReactNode;
}

// Keep the rendered album and document cards intact while navigating the viewer.
export function PhotoViewer({
  photos,
  labels,
  formatFileSize,
  children,
}: PhotoViewerProps) {
  const [preview, setPreview] = React.useState<Preview>();
  const selected = photos.findIndex((photo) => photo.id === preview?.id);
  const active = photos[selected];
  if (preview && !active) setPreview(undefined);

  function show(offset: number) {
    if (!preview) return;
    const index = (selected + offset + photos.length) % photos.length;
    setPreview({ ...preview, id: photos[index].id });
  }

  return (
    <OpenPhoto.Provider value={setPreview}>
      {children}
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
          {photos.length > 1 && (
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
    </OpenPhoto.Provider>
  );
}
