import * as React from 'react';
import { ScrollbarEnabled } from '../ChatContainer/appearance.js';
import { chatContainer } from '../ChatContainer/chat-container/chat-container.js';
import { chatScrollbar } from './chat-scrollbar/chat-scrollbar.js';

const useLayout =
  typeof document === 'undefined' ? React.useEffect : React.useLayoutEffect;

interface Props {
  enabled?: boolean;
  as?: 'div' | 'li';
  sidebar?: boolean;
}

// Keep the viewport itself scrollable. Only the thumb moves on scroll, so
// dragging, keyboard scrolling and history restoration share one position.
export function ScrollOverlay({ enabled, as: Anchor = 'div', sidebar }: Props) {
  const inherited = React.useContext(ScrollbarEnabled);
  const show = enabled ?? inherited;
  const track = React.useRef<HTMLDivElement>(null);
  const thumb = React.useRef<HTMLDivElement>(null);

  useLayout(() => {
    if (!show) return;
    const rail = track.current!;
    const handle = thumb.current!;
    const anchor = rail.parentElement!;
    const parent = anchor.parentElement!;
    const viewport =
      (sidebar && parent.closest<HTMLElement>('[data-rg-searchable]')) ||
      parent;
    const panel = viewport.parentElement;
    const area =
      Anchor === 'div' && panel?.classList.contains(chatContainer())
        ? panel
        : viewport;

    function sync() {
      const range = viewport.scrollHeight - viewport.clientHeight;
      if (range <= 0) return;
      const progress = Math.max(0, Math.min(1, viewport.scrollTop / range));
      handle.style.setProperty('--rg-rail-progress', String(progress));
    }

    function measure() {
      const header =
        viewport === parent
          ? 0
          : parent.getBoundingClientRect().top -
            viewport.getBoundingClientRect().top +
            viewport.scrollTop;
      const height = viewport.clientHeight - header;
      const css = getComputedStyle(viewport);
      // Older themes used native scrollbar-width keywords instead of lengths.
      const width = css.getPropertyValue('--rg-scrollbar-width').trim();
      rail.style.inlineSize =
        width === 'thin' ? '5px' : width === 'auto' ? '8px' : '';
      const padding =
        parseFloat(css.paddingTop) + parseFloat(css.paddingBottom);
      rail.style.setProperty('--rg-rail-padding', css.paddingRight);
      rail.style.setProperty(
        '--rg-rail-height',
        Math.max(0, height - padding) + 'px',
      );
      const total = viewport.scrollHeight - header;
      anchor.hidden = height <= 0 || total <= height || width === 'none';
      if (anchor.hidden) return;
      handle.style.setProperty('--rg-rail-ratio', (100 * height) / total + '%');
      sync();
    }

    let grip = 0;
    function move(event: PointerEvent) {
      if (!rail.hasPointerCapture(event.pointerId)) return;
      const box = rail.getBoundingClientRect();
      const height = handle.getBoundingClientRect().height;
      const travel = box.height - height;
      if (travel <= 0) return;
      const position = (event.clientY - box.top - height * grip) / travel;
      viewport.scrollTop =
        position * (viewport.scrollHeight - viewport.clientHeight);
    }

    function start(event: PointerEvent) {
      if (event.button !== 0 || !event.isPrimary) return;
      event.preventDefault();
      const box = handle.getBoundingClientRect();
      const offset = (event.clientY - box.top) / box.height;
      grip = offset >= 0 && offset <= 1 ? offset : 0.5;
      rail.setPointerCapture(event.pointerId);
      rail.dataset.dragging = '';
      move(event);
    }

    function enter() {
      measure();
      rail.dataset.hover = '';
    }
    // Resizing under the pointer can skip pointerenter after a captured drag.
    function hover() {
      if (
        !rail.hasAttribute('data-hover') &&
        !rail.hasAttribute('data-dragging')
      )
        enter();
    }
    function leave() {
      delete rail.dataset.hover;
    }
    function stop(event: PointerEvent) {
      delete rail.dataset.dragging;
      // WebKit can retain :hover after releasing capture outside the chat.
      const target = rail.ownerDocument.elementFromPoint(
        event.clientX,
        event.clientY,
      );
      if (!area.contains(target)) leave();
    }

    const resize =
      typeof ResizeObserver !== 'undefined' && new ResizeObserver(measure);
    // MessageList has one content element. Standalone regions and dialog
    // lists can add, remove or resize individual children.
    function observe() {
      if (resize) {
        resize.disconnect();
        resize.observe(viewport);
        for (const child of viewport.children)
          if (child !== anchor) resize.observe(child);
      }
      measure();
    }
    const mutations = new MutationObserver(observe);
    mutations.observe(viewport, { childList: true });
    observe();
    rail.toggleAttribute('data-hover', area.matches(':hover'));
    viewport.addEventListener('scroll', sync, { passive: true });
    area.addEventListener('pointerenter', enter);
    area.addEventListener('pointermove', hover);
    area.addEventListener('pointerleave', leave);
    rail.addEventListener('pointerdown', start);
    rail.addEventListener('pointermove', move);
    rail.addEventListener('lostpointercapture', stop);
    return () => {
      if (resize) resize.disconnect();
      mutations.disconnect();
      viewport.removeEventListener('scroll', sync);
      area.removeEventListener('pointerenter', enter);
      area.removeEventListener('pointermove', hover);
      area.removeEventListener('pointerleave', leave);
      rail.removeEventListener('pointerdown', start);
      rail.removeEventListener('pointermove', move);
      rail.removeEventListener('lostpointercapture', stop);
    };
  }, [show, Anchor, sidebar]);

  if (!show) return null;
  return (
    <Anchor className={chatScrollbar('overlay')} hidden aria-hidden="true">
      <div ref={track} className={chatScrollbar('track')}>
        <div ref={thumb} className={chatScrollbar('thumb')} />
      </div>
    </Anchor>
  );
}
