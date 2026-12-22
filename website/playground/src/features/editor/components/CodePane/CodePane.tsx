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
  ensureSyntaxTree,
  foldGutter,
  foldKeymap,
  indentOnInput,
  syntaxHighlighting,
} from '@codemirror/language';
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { json } from '@codemirror/lang-json';
import { jsx, syntax } from '../../lib/syntax';
import type { EditorContact, FileName } from '../../hooks/useExample';
import { Icon } from '../../../../components/Icon/Icon';

interface PaneProps {
  contact?: EditorContact;
  attach: (file: FileName, view?: EditorView) => void;
  onPreview: () => void;
  file: FileName;
  initial: string;
  onEdit: (file: FileName, value: string) => void;
}

// Use the top-level array index, not the first matching name (which can
// also appear in a forwarded message). Never move a cursor during an edit.
function revealContact(view: EditorView, index: number) {
  const { state } = view;
  const tree = ensureSyntaxTree(state, state.doc.length);
  const item = tree?.topNode.getChild('Array')?.getChildren('Object')[index];
  if (!item) return;
  view.dispatch({
    selection: { anchor: item.from },
    effects: EditorView.scrollIntoView(item.from, { y: 'start', yMargin: 12 }),
  });
}

export function CodePane({
  file,
  initial,
  onEdit,
  contact,
  attach,
  onPreview,
}: PaneProps) {
  const parent = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorView | null>(null);
  const hint = useId();
  const [position, setPosition] = useState('Ln 1, Col 1');
  const label = file.endsWith('.jsx') ? 'JSX' : 'JSON';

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
        // Jump inside the code only. Aligning the whole page would hide
        // the tabs when the contact is already near the top of the editor.
        EditorView.scrollHandler.of((view, range, options) => {
          if (options.y !== 'start') return false;
          view.scrollDOM.scrollTop =
            view.lineBlockAt(range.head).top +
            view.documentPadding.top -
            options.yMargin;
          return true;
        }),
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
    editor.current = view;
    attach(file, view);
    return () => {
      attach(file);
      editor.current = null;
      view.destroy();
    };
  }, [attach, file, hint, initial, label, onEdit]);

  const index = contact?.index;
  useEffect(() => {
    const view = editor.current;
    if (view && !view.hasFocus && index != null) revealContact(view, index);
  }, [contact?.id, index]);

  return (
    <>
      <div className="code-pane" ref={parent} />
      <div className="editor-status">
        <span className="editor-hint">
          <span className="instructions">
            {contact ? (
              <button
                type="button"
                className="jump-contact"
                title={'Jump to ' + contact.name}
                onClick={() => {
                  const view = editor.current!;
                  revealContact(view, contact.index);
                  view.focus();
                }}
              >
                Jump to {contact.name}
              </button>
            ) : label === 'JSX' ? (
              file === 'Chats.jsx' ? (
                'Edit the inbox and conversation.'
              ) : (
                'Edit the JSX to update the chat.'
              )
            ) : file === 'chats.json' ? (
              'Edit contacts and their messages.'
            ) : (
              'Edit the sample messages.'
            )}
          </span>
          <span className="leave" id={hint}>
            Esc then Tab to leave the editor
          </span>
        </span>
        <span className="position">{position}</span>
        <span>{label}</span>
        <button
          className="return-preview"
          type="button"
          title="Back to preview"
          aria-label="Back to preview"
          onClick={onPreview}
        >
          <Icon name="up" />
        </button>
      </div>
    </>
  );
}
