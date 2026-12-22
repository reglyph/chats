import * as React from 'react';
import { chatInput } from '../../chat-input/chat-input.js';

export function visible(target: HTMLElement) {
  if (target.closest('[hidden], [inert]')) return false;
  if (target.checkVisibility)
    return target.checkVisibility({ visibilityProperty: true });
  for (let node: HTMLElement | null = target; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
  }
  return true;
}

// Only an unambiguous active composer may receive a drop outside its own field.
function dropTarget(panel: HTMLElement) {
  let active: HTMLElement | undefined;
  for (const candidate of panel.querySelectorAll<HTMLElement>(
    '[data-rg-drop-target]',
  )) {
    if (candidate.closest('[data-rg-chat]') !== panel || !visible(candidate))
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
  function drop(event: DragEvent) {
    setDragging(false);
    if (event.defaultPrevented || !event.dataTransfer?.files.length) return;
    event.preventDefault();
    select(Array.from(event.dataTransfer.files));
  }

  const receive = React.useRef(drop);

  React.useEffect(() => {
    receive.current = drop;
  });

  // Let React run the host's field handlers before handling files in the composer.
  React.useEffect(() => {
    const input = root.current;
    if (!input || !allowDrop) return;
    const panel = '[data-rg-chat]';
    const container = input.closest<HTMLElement>(panel) ?? input;
    const accepts = (event: DragEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return false;
      if (input.contains(target)) return visible(input);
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
      if (accepts(event)) receive.current(event);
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
  }, [root, allowDrop]);
  return { dragging, drop };
}
