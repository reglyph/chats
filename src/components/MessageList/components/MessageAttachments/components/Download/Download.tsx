import type { Attachment } from '../../../../../../types/index.js';
import { message } from '../../../../../../shared/bem/blocks/message.js';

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
