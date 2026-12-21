import { lazy, useState } from 'react';
import { ChatPopup } from '@reglyph/chats';
import { Deferred } from './Deferred';
import { Icon } from './Icon';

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
  },
);

// Fetch the selected file and syntax highlighter together on first use.
const files = Object.fromEntries(
  Object.entries(sources).map(([name, load]) => {
    const file = name.replace(/^\.\//, '');
    const File = lazy(async () => {
      const [text, { default: SourceViewer }] = await Promise.all([
        load(),
        import('./SourceViewer'),
      ]);
      return { default: () => <SourceViewer file={file} text={text} /> };
    });
    return [file, File] as const;
  }),
);

export function Source({ initial }: { initial: string }) {
  const [anchor, setAnchor] = useState<HTMLButtonElement>();
  const [file, setFile] = useState(initial);
  const File = files[file];

  return (
    <>
      <button
        className="source-button"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        title="View the example source files (read only)"
        onClick={(event) => setAnchor(anchor ? undefined : event.currentTarget)}
      >
        <Icon name="code" size={18} /> View source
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
              onChange={(event) => setFile(event.target.value)}
            >
              {Object.keys(files).map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            <button
              type="button"
              aria-label="Close"
              onClick={() => {
                setAnchor(undefined);
                anchor.focus();
              }}
            >
              <Icon name="close" size={20} />
            </button>
          </div>
          <Deferred
            key={file}
            label="the source file"
            fallback={
              <div className="source-loading" role="status">
                Loading {file}…
              </div>
            }
          >
            <File />
          </Deferred>
        </ChatPopup>
      )}
    </>
  );
}
