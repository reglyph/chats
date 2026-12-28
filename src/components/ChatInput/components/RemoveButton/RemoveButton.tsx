import { chatInput } from '../../chat-input/chat-input.js';
import type { PreviewProps } from '../../types/preview.js';

export function RemoveButton({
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
