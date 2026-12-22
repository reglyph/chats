import { useState } from 'react';
import { Icon } from '../../../../components/Icon/Icon';
import Highlighted from '../../../editor/components/Highlighted/Highlighted';

export default function SourceViewer({
  file,
  text,
}: {
  file: string;
  text: string;
}) {
  const [feedback, setFeedback] = useState('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback('Copied');
    } catch {
      setFeedback('Select the code and copy it manually.');
    }
  }

  return (
    <>
      <pre tabIndex={0}>
        <Highlighted file={file} text={text} />
      </pre>
      <div className="source-bar">
        <span role="status">{feedback || 'Read only'}</span>
        <button type="button" onClick={copy}>
          <Icon name="copy" /> Copy code
        </button>
      </div>
    </>
  );
}
