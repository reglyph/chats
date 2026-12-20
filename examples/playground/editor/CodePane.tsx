import { useEffect, useId, useRef, useState } from 'react';
import { EditorState } from '@codemirror/state';
import {
  drawSelection,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from '@codemirror/view';
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from '@codemirror/commands';
import {
  bracketMatching,
  foldGutter,
  foldKeymap,
  indentOnInput,
  syntaxHighlighting,
} from '@codemirror/language';
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { json } from '@codemirror/lang-json';
import { jsx, syntax } from './syntax';
import type { FileName } from './example';

interface PaneProps {
  file: FileName;
  initial: string;
  onEdit: (file: FileName, value: string) => void;
}

export function CodePane({ file, initial, onEdit }: PaneProps) {
  const parent = useRef<HTMLDivElement>(null);
  const hint = useId();
  const [position, setPosition] = useState('Ln 1, Col 1');
  const label = file === 'Chat.jsx' ? 'JSX' : 'JSON';

  useEffect(() => {
    const view = new EditorView({
      parent: parent.current!,
      doc: initial,
      extensions: [
        EditorState.tabSize.of(2),
        EditorView.contentAttributes.of({
          'aria-label': `${label} editor`,
          'aria-describedby': hint,
          'spellcheck': 'false',
        }),
        EditorView.darkTheme.of(true),
        EditorView.lineWrapping,
        lineNumbers(),
        highlightActiveLineGutter(),
        foldGutter(),
        history(),
        drawSelection(),
        highlightActiveLine(),
        bracketMatching(),
        indentOnInput(),
        closeBrackets(),
        keymap.of([
          ...closeBracketsKeymap,
          ...defaultKeymap,
          ...historyKeymap,
          ...foldKeymap,
          indentWithTab,
        ]),
        label === 'JSX' ? jsx : json(),
        syntaxHighlighting(syntax),
        EditorView.updateListener.of(({ docChanged, selectionSet, state }) => {
          if (docChanged) onEdit(file, state.doc.toString());
          if (docChanged || selectionSet) {
            const head = state.selection.main.head;
            const line = state.doc.lineAt(head);
            setPosition(`Ln ${line.number}, Col ${head - line.from + 1}`);
          }
        }),
      ],
    });
    return () => view.destroy();
  }, [file, hint, initial, label, onEdit]);

  return (
    <>
      <div className="code-pane" ref={parent} />
      <div className="editor-status">
        <span>
          <span className="instructions">
            {label === 'JSX'
              ? 'Edit the JSX to update the chat.'
              : file === 'chats.json'
                ? 'Edit contacts and their messages.'
                : 'Edit the sample messages.'}
          </span>
          <span className="leave" id={hint}>
            Esc then Tab to leave the editor
          </span>
        </span>
        <span className="position">{position}</span>
        <span>{label}</span>
      </div>
    </>
  );
}
