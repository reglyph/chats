import { useRef, useState } from 'react';
import { Icon } from './Icon';
import conversation from './Conversation.tsx?raw';
import demo from './Demo.tsx?raw';
import order from './OrderCard.tsx?raw';
import unstyled from './unstyled.tsx?raw';
import toolbar from './Toolbar.tsx?raw';
import options from './Options.tsx?raw';
import icon from './Icon.tsx?raw';
import data from './data.ts?raw';
import customCss from './custom.css?raw';
import playgroundCss from './playground.css?raw';

const files = {
  'Conversation.tsx': conversation,
  'Demo.tsx': demo,
  'OrderCard.tsx': order,
  'Options.tsx': options,
  'Toolbar.tsx': toolbar,
  'Icon.tsx': icon,
  'data.ts': data,
  'playground.css': playgroundCss,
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
            aria-label="Close"
          >
            <Icon name="close" size={20} />
          </button>
        </div>
        <pre key={file} tabIndex={0}>
          <code>{files[file]}</code>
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
