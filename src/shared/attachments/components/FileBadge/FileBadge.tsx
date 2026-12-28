import { message } from '../../../bem/blocks/message.js';

export function FileBadge({ name }: { name: string }) {
  const type = /\.([a-z0-9]{1,5})$/i.exec(name)?.[1].toUpperCase();
  const color =
    type === 'PDF'
      ? 'red'
      : /^(CSV|XLSX?|ODS)$/.test(type ?? '')
        ? 'green'
        : /^(ZIP|RAR|7Z|PPTX?)$/.test(type ?? '')
          ? 'orange'
          : 'blue';

  return (
    <span className={message('badge', { color })} aria-hidden="true">
      <svg width="34" height="40" viewBox="0 0 34 40" fill="currentColor">
        <path d="M5 0h17l12 12v23a5 5 0 0 1-5 5H5a5 5 0 0 1-5-5V5a5 5 0 0 1 5-5Z" />
        <path d="M22 0v8a4 4 0 0 0 4 4h8Z" fill="white" opacity=".45" />
      </svg>
      <span>{type || 'FILE'}</span>
    </span>
  );
}
