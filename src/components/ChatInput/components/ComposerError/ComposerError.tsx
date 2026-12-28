import * as React from 'react';
import { chatInput } from '../../chat-input/chat-input.js';
import { useComposerContext } from '../../contexts/ComposerContext.js';

interface ComposerErrorProps {
  error: string | { index: number; name: string; error: string };
}

export const ComposerError = React.memo(function ComposerError({
  error,
}: ComposerErrorProps) {
  const { field, fileId, errorId } = useComposerContext();

  function showFailure() {
    if (typeof error === 'string') return;

    const tree = field.current?.getRootNode() as Document | ShadowRoot;
    const preview = tree?.getElementById?.(fileId + '-' + error.index);

    preview?.parentElement?.scrollIntoView?.({
      block: 'nearest',
      inline: 'nearest',
    });
    preview?.focus({ preventScroll: true });
  }

  return (
    <div className={chatInput('error')} id={errorId} role="alert">
      {typeof error === 'string' ? (
        error
      ) : (
        <>
          <button
            type="button"
            className={chatInput('locate')}
            onClick={showFailure}
          >
            <bdi>{error.name}</bdi>
          </button>{' '}
          · {error.error}
        </>
      )}
    </div>
  );
});
