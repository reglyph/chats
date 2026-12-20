import { lazy, Suspense, useState } from 'react';
import { ChatPopup } from '@reglyph/chats';
import { Icon } from './Icon';

const Highlighted = lazy(() => import('./editor/Highlighted'));

const sources = import.meta.glob<string>(
  [
    './*.{ts,tsx,css}',
    './chats.json',
    './editor/*.{ts,tsx,css}',
    '../api/filePolicy.mjs',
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

export function Source({ initial }: { initial: string }) {
  const [anchor, setAnchor] = useState<HTMLButtonElement>();
  const [file, setFile] = useState(initial);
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
        aria-expanded={!!anchor}
        onClick={(event) => {
          setAnchor(anchor ? undefined : event.currentTarget);
          setFeedback('');
        }}
      >
        <Icon name="code" size={18} /> View code
      </button>
      {anchor && (
        <ChatPopup
          className="source"
          anchor={anchor}
          dismiss={() => setAnchor(undefined)}
          aria-label="Source code"
        >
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
              onClick={() => {
                setAnchor(undefined);
                anchor.focus();
              }}
              aria-label="Close"
            >
              <Icon name="close" size={20} />
            </button>
          </div>
          <pre key={file} tabIndex={0}>
            <Suspense fallback={<code>{files[file]}</code>}>
              <Highlighted file={file} text={files[file]} />
            </Suspense>
          </pre>
          <div className="source-bar">
            <span role="status">{feedback}</span>
            <button type="button" onClick={copy}>
              <Icon name="copy" /> Copy code
            </button>
          </div>
        </ChatPopup>
      )}
    </>
  );
}
