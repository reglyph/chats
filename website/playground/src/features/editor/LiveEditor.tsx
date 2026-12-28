import { useCallback, useEffect, useRef, useState } from 'react';
import { isolateHistory, undo } from '@codemirror/commands';
import type { EditorView } from '@codemirror/view';
import { jsonLanguage } from '@codemirror/lang-json';
import { Icon } from '../../components/Icon/Icon';
import { CodePane } from './components/CodePane/CodePane';
import type { EditorContact, Example, FileName } from './hooks/useExample';

interface EditorProps {
  files: Example;
  apply: (file: FileName, source: string) => void;
  split: boolean;
  onSplit: () => void;
  onPreview: () => void;
  contact?: EditorContact;
}

function jsonPosition(source: string) {
  if (source.length > 65536) return '';
  const cursor = jsonLanguage.parser.parse(source).cursor();
  while (cursor.next()) {
    if (!cursor.type.isError) continue;
    const lines = source.slice(0, cursor.from).split('\n');
    return `Line ${lines.length}, column ${lines[lines.length - 1].length + 1}. `;
  }
  return '';
}

export default function LiveEditor({
  files,
  apply,
  split,
  onSplit,
  onPreview,
  contact,
}: EditorProps) {
  const {
    tabs,
    opened,
    active,
    select,
    valid,
    errors,
    attach,
    edit,
    restoreButton,
    restore,
    undoRestore,
    copy,
    feedback,
  } = useEditor(files, apply);

  function renderTab(file: FileName) {
    function selectTab() {
      select(file);
    }

    const icon = file.endsWith('.jsx') ? '<>' : '{}';
    return (
      <button
        type="button"
        className="file"
        key={file}
        aria-pressed={file === active}
        aria-description={errors[file] || undefined}
        onClick={selectTab}
      >
        <span aria-hidden="true">{icon}</span>
        {file}
        {errors[file] && <span className="issue" aria-hidden="true" />}
      </button>
    );
  }

  function renderPane(file: FileName) {
    const currentContact =
      file === 'chats.json' && active === file && !errors[file]
        ? contact
        : undefined;
    return (
      <div className="editor-file" hidden={file !== active} key={file}>
        <CodePane
          file={file}
          initial={files[file]!}
          onEdit={edit}
          attach={attach}
          contact={currentContact}
          onPreview={onPreview}
        />
      </div>
    );
  }

  const buttons = tabs.map(renderTab);
  const panes = opened.map(renderPane);

  return (
    <>
      <div className="editor-bar">
        {buttons}
        <div className="editor-tools">
          {valid && <span className="live">Live</span>}
          <button
            type="button"
            aria-label="Side by side"
            title="Side by side"
            aria-pressed={split}
            className="split-toggle"
            onClick={onSplit}
          >
            <Icon name="split" />
          </button>
          <button
            ref={restoreButton}
            type="button"
            title="Restore the original code and data in both files"
            aria-label="Restore example"
            aria-description="Restore the original code and data in both files"
            onClick={restore}
          >
            <Icon name="reset" />
            <span>Restore</span>
          </button>
          <button
            type="button"
            title="Copy code"
            aria-label="Copy code"
            onClick={copy}
          >
            <Icon name={feedback === 'Copied' ? 'check' : 'copy'} />
            <span>Copy</span>
          </button>
        </div>
      </div>
      {errors[active] && (
        <div role="alert" className="editor-error">
          {errors[active]} Showing the last valid preview.
        </div>
      )}
      {feedback && (
        <span className="copy-result" role="status">
          {feedback}
          {feedback === 'Example restored' && (
            <button type="button" onClick={undoRestore}>
              Undo
            </button>
          )}
        </span>
      )}
      {panes}
    </>
  );
}

function useEditor(files: Example, apply: EditorProps['apply']) {
  const tabs = Object.keys(files) as FileName[];
  const restoreButton = useRef<HTMLButtonElement>(null);
  const views = useRef(new Map<FileName, EditorView>());
  const attach = useCallback((file: FileName, view?: EditorView) => {
    if (view) views.current.set(file, view);
    else views.current.delete(file);
  }, []);
  const [active, setActive] = useState(tabs[0]);
  const [errors, setErrors] = useState<Partial<Example>>({});
  const valid = !tabs.some((file) => errors[file]);
  const [restored, setRestored] = useState<FileName[]>([]);
  const [opened, setOpened] = useState([tabs[0]]);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(
      () => setFeedback(''),
      feedback === 'Example restored' ? 6000 : 2400,
    );
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const edit = useCallback(
    (file: FileName, source: string) => {
      setFeedback('');
      let error = '';
      try {
        apply(file, source);
      } catch (reason) {
        error = reason instanceof Error ? reason.message : 'Check your code.';
        if (file.endsWith('.json')) error = jsonPosition(source) + error;
      }
      setErrors((current) => ({ ...current, [file]: error }));
    },
    [apply],
  );

  function restore() {
    const changed: FileName[] = [];
    for (const [file, view] of views.current) {
      const source = files[file]!;
      if (view.state.doc.toString() === source) continue;
      changed.push(file);
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: source },
        annotations: isolateHistory.of('full'),
        selection: { anchor: 0 },
        scrollIntoView: true,
      });
    }
    if (changed.length) {
      setRestored(changed);
      setFeedback('Example restored');
    }
  }

  function undoRestore() {
    for (const file of restored) undo(views.current.get(file)!);
    restoreButton.current?.focus({ preventScroll: true });
    setFeedback('Changes restored');
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(
        views.current.get(active)!.state.doc.toString(),
      );
      setFeedback('Copied');
    } catch {
      setFeedback('Select the code and copy it manually.');
    }
  }

  function select(file: FileName) {
    setActive(file);
    if (!opened.includes(file)) setOpened([...opened, file]);
    setFeedback('');
  }

  return {
    tabs,
    opened,
    active,
    select,
    valid,
    errors,
    attach,
    edit,
    restoreButton,
    restore,
    undoRestore,
    copy,
    feedback,
  };
}
