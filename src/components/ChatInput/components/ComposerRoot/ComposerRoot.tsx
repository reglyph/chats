import * as React from 'react';
import { chatInput } from '../../chat-input/chat-input.js';
import {
  ComposerContext,
  type ComposerScope,
} from '../../contexts/ComposerContext.js';

export interface RootProps extends Pick<
  ComposerScope,
  'field' | 'labels' | 'locked'
> {
  root: React.Ref<HTMLDivElement>;
  hidden?: boolean;
  disabled?: boolean;
  pending: boolean;
  picker: boolean;
  dragging: boolean;
  onPaste: React.ClipboardEventHandler<HTMLDivElement>;
  onDrop: React.DragEventHandler<HTMLDivElement>;
  children: React.ReactNode;
}

export function ComposerRoot({
  root,
  field,
  labels,
  locked,
  hidden,
  disabled,
  pending,
  picker,
  dragging,
  onPaste,
  onDrop,
  children,
}: RootProps) {
  const errorId = React.useId();
  const replyId = React.useId();
  const fileId = React.useId();
  // Only share what the parts need in common. Typing must not invalidate previews.
  const scope = React.useMemo(
    () => ({ field, labels, locked, replyId, fileId, errorId }),
    [field, labels, locked, replyId, fileId, errorId],
  );

  return (
    <ComposerContext.Provider value={scope}>
      <div
        ref={root}
        hidden={hidden}
        data-rg-drop-target={picker && !locked ? '' : undefined}
        aria-busy={pending || undefined}
        className={chatInput({ files: picker, disabled })}
        onPaste={onPaste}
        onDrop={onDrop}
      >
        {dragging && (
          <div className={chatInput('drop')}>{labels.dropFiles}</div>
        )}
        {children}
      </div>
    </ComposerContext.Provider>
  );
}
