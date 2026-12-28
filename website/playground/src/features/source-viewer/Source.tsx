import { lazy, useState, type ChangeEvent } from 'react';
import { usePopup } from '../../hooks/usePopup';
import { ChatPopup } from '@reglyph/chats';
import { Deferred } from '../../components/Deferred/Deferred';
import { Icon } from '../../components/Icon/Icon';

const sources = import.meta.glob<string>(['../../**/*.{tsx,ts,css,json}'], {
  query: '?raw',
  import: 'default',
});

// Fetch the selected file and syntax highlighter together on first use.
const files = Object.fromEntries(
  Object.entries(sources).map(([name, load]) => {
    const file = name.split('/').pop()!;
    const File = lazy(async () => {
      const [text, { default: SourceViewer }] = await Promise.all([
        load(),
        import('./components/SourceViewer/SourceViewer'),
      ]);
      return { default: () => <SourceViewer file={file} text={text} /> };
    });
    return [file, File] as const;
  }),
);

function renderFile(name: string) {
  return <option key={name}>{name}</option>;
}

const fileOptions = Object.keys(files).map(renderFile);

export function Source({ initial }: { initial: string }) {
  const { anchor, toggle, dismiss, close } = usePopup();
  const [file, setFile] = useState(initial);
  const File = files[file];

  function selectFile(event: ChangeEvent<HTMLSelectElement>) {
    setFile(event.currentTarget.value);
  }

  return (
    <>
      <button
        className="source-button"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        title="View the example source files (read only)"
        onClick={toggle}
      >
        <Icon name="code" size={18} /> View source
      </button>
      {anchor && (
        <ChatPopup
          className="source"
          anchor={anchor}
          dismiss={dismiss}
          aria-label="Source code"
        >
          <div className="source-bar">
            <select aria-label="File" value={file} onChange={selectFile}>
              {fileOptions}
            </select>
            <button type="button" aria-label="Close" onClick={close}>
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
