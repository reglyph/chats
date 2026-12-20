import { FileBadge } from './FileBadge.js';
import { message } from './message/message.js';
import type { Attachment } from './types/content.js';

interface AttachmentCardProps {
  file: Attachment;
  size: string;
  openLabel: string;
  unavailable: string;
  downloadLabel: string;
}

export function Download({ file, label }: { file: Attachment; label: string }) {
  if (!file.url) return null;
  return (
    <a
      className={message('download')}
      href={file.url}
      download={file.name}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label + ' ' + file.name}
      title={label}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3v12m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
      </svg>
    </a>
  );
}

export function AttachmentCard({
  file,
  size,
  openLabel,
  unavailable,
  downloadLabel,
}: AttachmentCardProps) {
  const { name, url } = file;
  return (
    <div className={message('attachment')}>
      <FileBadge name={name} />
      <div className={message('file-info')}>
        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${openLabel} ${name}`}
            title={name}
          >
            <bdi>{name}</bdi>
          </a>
        ) : (
          <bdi title={name}>{name}</bdi>
        )}
        <span>{size}</span>
        {!url && (
          <>
            {' '}
            · <span>{unavailable}</span>
          </>
        )}
      </div>
      <Download file={file} label={downloadLabel} />
    </div>
  );
}
