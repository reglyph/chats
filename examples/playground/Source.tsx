import { lazy, Suspense, useRef, useState } from 'react';
import { Icon } from './Icon';

const Highlighted = lazy(() => import('./editor/Highlighted'));

const sources = import.meta.glob<string>(
  [
    './*.{ts,tsx,css}',
    './editor/*.{ts,tsx,css}',
    '../../integration/reference/*.ts',
    '../../integration/reference/http/*.ts',
  ],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
);
const files = Object.fromEntries(
  Object.entries(sources).map(([name, text]) => [
    name.replace(/^\.\//, ''),
    text,
  ]),
);

export function Source({ http }: { http: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [file, setFile] = useState(http ? 'HttpDemo.tsx' : 'Conversation.tsx');
  const [opened, setOpened] = useState(false);
  const [feedback, setFeedback] = useState('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(files[file]);
      setFeedback('Copied');
    } catch {
      setFeedback('Select the code and copy it manually.');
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
          setOpened(true);
          setFeedback('');
          dialog.current?.showModal();
        }}
      >
        <Icon name="code" size={18} /> View code
      </button>
      <dialog className="source" ref={dialog} aria-label="Source code">
        <div className="source-bar">
          <select
            aria-label="File"
            value={file}
            onChange={(event) => {
              setFile(event.target.value);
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
            aria-label="Close"
          >
            <Icon name="close" size={20} />
          </button>
        </div>
        <pre key={file} tabIndex={0}>
          {opened && (
            <Suspense fallback={<code>{files[file]}</code>}>
              <Highlighted file={file} text={files[file]} />
            </Suspense>
          )}
        </pre>
        <div className="source-bar">
          <span role="status">{feedback}</span>
          <button type="button" onClick={copy}>
            <Icon name="copy" /> Copy code
          </button>
        </div>
      </dialog>
    </>
  );
}
