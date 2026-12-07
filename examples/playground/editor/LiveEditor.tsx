import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '../Icon';
import { CodePane } from './CodePane';
import type { Example, FileName } from './example';
import './editor.css';

interface EditorProps {
  files: Example;
  apply: (file: FileName, source: string) => void;
}

const tabs: FileName[] = ['Chat.jsx', 'messages.json'];

export default function LiveEditor({ files, apply }: EditorProps) {
  const contents = useRef({ ...files });
  const [active, setActive] = useState<FileName>('Chat.jsx');
  const [errors, setErrors] = useState<Partial<Example>>({});
  const valid = !tabs.some((file) => errors[file]);
  const [revision, setRevision] = useState(0);
  const [split, setSplit] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(''), 2400);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const edit = useCallback(
    (file: FileName, source: string) => {
      contents.current[file] = source;
      setFeedback('');
      let error = '';
      try {
        apply(file, source);
      } catch (reason) {
        error = reason instanceof Error ? reason.message : 'Check your code.';
      }
      setErrors((current) => ({ ...current, [file]: error }));
    },
    [apply],
  );

  function restore() {
    for (const file of tabs) edit(file, files[file]);
    setRevision((value) => value + 1);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(contents.current[active]);
      setFeedback('Copied');
    } catch {
      setFeedback('Select the code and copy it manually.');
    }
  }

  return (
    <div className={split ? 'live-editor split' : 'live-editor'}>
      <div className="editor-bar">
        {tabs.map((file) => (
          <button
            type="button"
            className="file"
            key={file}
            aria-pressed={file === active}
            aria-description={errors[file] || undefined}
            onClick={() => {
              setActive(file);
              setFeedback('');
            }}
          >
            <span aria-hidden="true">{file === 'Chat.jsx' ? '<>' : '{}'}</span>
            {file}
            {errors[file] && <span className="issue" aria-hidden="true" />}
          </button>
        ))}
        <div className="editor-tools">
          {valid && <span className="live">Live</span>}
          <button
            type="button"
            aria-label="Side by side"
            title="Side by side"
            aria-pressed={split}
            className="split-toggle"
            onClick={(event) => {
              const toggle = event.currentTarget;
              setSplit(!split);
              requestAnimationFrame(() =>
                toggle
                  .closest('.live-editor')
                  ?.scrollIntoView({ block: 'center' }),
              );
            }}
          >
            <Icon name="split" />
          </button>
          <button
            type="button"
            title="Restore example"
            aria-label="Restore example"
            onClick={restore}
          >
            <Icon name="reset" />
          </button>
          <button
            type="button"
            title="Copy code"
            aria-label="Copy code"
            onClick={copy}
          >
            <Icon name={feedback === 'Copied' ? 'check' : 'copy'} />
          </button>
        </div>
      </div>
      {tabs.map((file) => (
        <div hidden={file !== active} key={file + revision}>
          <CodePane file={file} initial={files[file]} onEdit={edit} />
        </div>
      ))}
      {errors[active] && (
        <div role="alert" className="editor-error">
          {errors[active]} Showing the last valid preview.
        </div>
      )}
      {feedback && (
        <span className="copy-result" role="status">
          {feedback}
        </span>
      )}
    </div>
  );
}
