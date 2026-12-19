import { useState } from 'react';
import { message } from './message/message.js';
import type { Attachment } from './types/content.js';

interface AttachmentCardProps {
  file: Attachment;
  size: string;
  openLabel: string;
  unavailable: string;
  previewUnavailable: string;
}

export function AttachmentCard({
  file: { kind, name, url, alt },
  size,
  openLabel,
  unavailable,
  previewUnavailable,
}: AttachmentCardProps) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={message('attachment')}>
      {kind === 'image' &&
        url &&
        (failed ? (
          <span>{previewUnavailable}</span>
        ) : (
          <img
            className={message('preview')}
            src={url}
            alt={alt || name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
          />
        ))}
      <bdi>{name}</bdi>
      <div className={message('file-info')}>
        <span>{size}</span>
        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${openLabel} ${name}`}
          >
            {openLabel}
          </a>
        ) : (
          <span>{unavailable}</span>
        )}
      </div>
    </div>
  );
}
