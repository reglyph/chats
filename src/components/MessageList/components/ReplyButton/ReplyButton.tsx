import type { ButtonHTMLAttributes } from 'react';

export function ReplyButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...props}>
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M10 5 4 11l6 6M4 11h9a7 7 0 0 1 7 7v1" />
      </svg>
    </button>
  );
}
