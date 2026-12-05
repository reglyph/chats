import { useRef, useState } from 'react';
import conversation from './Conversation.tsx?raw';
import demo from './Demo.tsx?raw';
import order from './OrderCard.tsx?raw';
import unstyled from './unstyled.tsx?raw';

import toolbar from './Toolbar.tsx?raw';
import options from './Options.tsx?raw';
import data from './data.ts?raw';
import customCss from './custom.css?raw';

const files = {
  'Conversation.tsx': conversation,
  'Demo.tsx': demo,
  'OrderCard.tsx': order,
  'Options.tsx': options,
  'Toolbar.tsx': toolbar,
  'data.ts': data,
  'unstyled.tsx': unstyled,
  'custom.css': customCss,
};

export function Source() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [file, setFile] = useState<keyof typeof files>('Conversation.tsx');
  const [feedback, setFeedback] = useState('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(files[file]);
      setFeedback('Скопировано');
    } catch {
      setFeedback('Выделите код и нажмите Ctrl+C');
    }
  }

  return (
    <>
      <button
        className="source-button"
        type="button"
        aria-haspopup="dialog"
        onClick={(event) => {
          event.currentTarget.focus();
          setFeedback('');
          dialog.current?.showModal();
        }}
      >
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m7 6-5 6 5 6m10-12 5 6-5 6m-4-15-2 18" />
        </svg>
        Код
      </button>
      <dialog className="source" ref={dialog} aria-label="Исходный код">
        <div className="source-bar">
          <select
            aria-label="Файл"
            value={file}
            onChange={(event) => {
              setFile(event.target.value as keyof typeof files);
              setFeedback('');
            }}
          >
            {Object.keys(files).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Закрыть"
          >
            ×
          </button>
        </div>
        <pre key={file} tabIndex={0}>
          <code>{files[file]}</code>
        </pre>
        <div className="source-bar">
          <span role="status">{feedback}</span>
          <button type="button" onClick={copy}>
            Копировать
          </button>
        </div>
      </dialog>
    </>
  );
}
