import { useMemo, type ReactNode } from 'react';
import { css } from '@codemirror/lang-css';
import { json } from '@codemirror/lang-json';
import { highlightCode } from '@lezer/highlight';
import { jsx, syntax } from '../../lib/syntax';

export default function Highlighted({
  file,
  text,
}: {
  file: string;
  text: string;
}) {
  const tokens = useMemo(() => {
    const language = file.endsWith('.css')
      ? css()
      : file.endsWith('.json')
        ? json()
        : jsx;
    const tree = language.language.parser.parse(text);
    const parts: ReactNode[] = [];
    highlightCode(
      text,
      tree,
      syntax,
      (code, classes) =>
        parts.push(
          classes ? (
            <span className={classes} key={parts.length}>
              {code}
            </span>
          ) : (
            code
          ),
        ),
      () => parts.push('\n'),
    );
    return parts;
  }, [text, file]);

  return <code>{tokens}</code>;
}
