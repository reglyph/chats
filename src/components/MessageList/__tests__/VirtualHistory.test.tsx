import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MessageList } from '../index.js';

const messages = Array.from({ length: 128 }, (_, index) => ({
  id: String(index),
  text: 'Message ' + index,
  type: 'incoming' as const,
  createdAt: '2026-03-04T20:30:00Z',
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('shows the full history if the browser lacks IntersectionObserver', () => {
  vi.stubGlobal('IntersectionObserver', undefined);
  const { container } = render(<MessageList messages={messages} virtualize />);

  expect(container.querySelectorAll('[data-message-id]')).toHaveLength(
    messages.length,
  );
});

it('keeps the active row when virtualization starts or an earlier page changes', () => {
  // Model the first layout before any observer callback can mount nearby rows.
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}

      unobserve() {}

      disconnect() {}
    },
  );
  const { rerender } = render(<MessageList messages={messages} />);
  const log = screen.getByRole('log');

  Object.defineProperties(log, {
    scrollHeight: { value: 6400 },
    clientHeight: { value: 300 },
  });
  let removed = 0;

  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: HTMLElement) {
      const id = this.dataset.messageId;

      if (!id) return new DOMRect(0, 0, 320, 300);

      return new DOMRect(
        0,
        (Number(id) - removed) * 50 - log.scrollTop,
        320,
        50,
      );
    },
  );
  log.scrollTop = 2010;
  fireEvent.scroll(log);
  rerender(<MessageList virtualize messages={messages} />);
  expect(screen.getByText('Message 40')).toBeInTheDocument();
  expect(log.scrollTop).toBe(2010);

  log.scrollTop = 2160;
  fireEvent.scroll(log);
  removed = 1;
  rerender(<MessageList virtualize messages={messages.slice(1)} />);
  expect(screen.getByText('Message 43')).toBeInTheDocument();
  expect(log.scrollTop).toBe(2110);
});

it('shares a viewport observer, retains focus and saves measured page heights', () => {
  const observe = vi.fn();
  const unobserve = vi.fn();
  const disconnect = vi.fn();
  const created = vi.fn();
  let notify!: (changes: IntersectionObserverEntry[]) => void;

  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe = observe;
      unobserve = unobserve;
      disconnect = disconnect;

      constructor(callback: typeof notify, options: IntersectionObserverInit) {
        notify = callback;
        created(options.root);
      }
    },
  );
  const { unmount } = render(
    <MessageList messages={messages} virtualize onReply={() => {}} />,
  );

  expect(created).toHaveBeenCalledExactlyOnceWith(screen.getByRole('log'));
  expect(observe).toHaveBeenCalledTimes(4);
  const page = observe.mock.calls[0][0] as HTMLElement;

  function show(isIntersecting: boolean) {
    act(() =>
      notify([
        {
          target: page,
          isIntersecting,
          boundingClientRect: new DOMRect(0, 0, 320, 1540),
          intersectionRatio: isIntersecting ? 1 : 0,
          intersectionRect: isIntersecting
            ? new DOMRect(0, 0, 320, 1540)
            : new DOMRect(),
          rootBounds: null,
          time: 0,
        },
      ]),
    );
  }

  expect(screen.queryByText('Message 0')).toBeNull();
  show(true);
  expect(screen.getByText('Message 0')).toBeInTheDocument();
  const reply = page.querySelector('button')!;

  fireEvent.focus(reply);
  show(false);
  expect(reply).toBeInTheDocument();
  fireEvent.blur(reply);
  expect(page).toBeEmptyDOMElement();
  expect(page.style.height).toBe('1540px');
  unmount();
  expect(unobserve).toHaveBeenCalledTimes(4);
  expect(disconnect).toHaveBeenCalledOnce();
});
