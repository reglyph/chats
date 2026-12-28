import * as React from 'react';
import { chatInput } from '../../chat-input/chat-input.js';
import { visible } from '../../../../shared/focus/utils/visible.js';

// The browser inherits disabled from a fieldset even when the props never change.
export function pickerDisabled(root: HTMLElement) {
  return !!root.querySelector(':scope > input[type="file"]:disabled');
}

// Only an unambiguous active composer may receive a drop outside its own field.
function dropTarget(panel: HTMLElement) {
  let active: HTMLElement | undefined;

  for (const candidate of panel.querySelectorAll<HTMLElement>(
    '[data-rg-drop-target]',
  )) {
    if (
      candidate.closest('[data-rg-chat]') !== panel ||
      pickerDisabled(candidate) ||
      !visible(candidate)
    )
      continue;
    if (active) return;

    active = candidate;
  }

  return active;
}

export function useFileDrop(
  root: React.RefObject<HTMLDivElement | null>,
  allowDrop: boolean,
  select: (files: File[]) => void,
) {
  const [dragging, setDragging] = React.useState(false);

  if (!allowDrop && dragging) setDragging(false);

  const drop = React.useCallback(
    (event: DragEvent) => {
      setDragging(false);

      if (event.defaultPrevented || !event.dataTransfer?.files.length) return;

      event.preventDefault();
      select(Array.from(event.dataTransfer.files));
    },
    [select],
  );

  // Let React run the host's field handlers before handling files in the composer.
  React.useEffect(() => {
    const input = root.current;

    if (!input || !allowDrop) return;

    const panel = '[data-rg-chat]';
    const container = input.closest<HTMLElement>(panel) ?? input;
    const accepts = (event: DragEvent) => {
      const target = event.target;

      if (!(target instanceof Element)) return false;
      if (input.contains(target))
        return !pickerDisabled(input) && visible(input);

      return (
        target.closest(panel) === container &&
        !target.closest('.' + chatInput()) &&
        !target.closest('[data-rg-sidebar]') &&
        dropTarget(container) === input
      );
    };
    const over = (event: DragEvent) => {
      if (
        event.defaultPrevented ||
        !event.dataTransfer?.types.includes('Files')
      )
        return;
      if (!accepts(event)) {
        setDragging(false);

        return;
      }

      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
      setDragging(true);
    };
    const leave = (event: DragEvent) => {
      if (!container.contains(event.relatedTarget as Node | null))
        setDragging(false);
    };
    const onDrop = (event: DragEvent) => {
      if (input.contains(event.target as Node)) return;
      if (accepts(event)) drop(event);
      else setDragging(false);
    };

    container.addEventListener('dragover', over);
    container.addEventListener('dragleave', leave);
    container.addEventListener('drop', onDrop);

    return () => {
      container.removeEventListener('dragover', over);
      container.removeEventListener('dragleave', leave);
      container.removeEventListener('drop', onDrop);
    };
  }, [root, allowDrop, drop]);

  return { dragging, drop };
}
