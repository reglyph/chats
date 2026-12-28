import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ChatPopup } from '../index.js';

it('allows a nested control to consume Escape before returning focus to the anchor', () => {
  const anchor = render(<button>Actions</button>).getByRole('button');
  const dismiss = vi.fn();

  render(
    <ChatPopup anchor={anchor} dismiss={dismiss} aria-label="Actions">
      <input
        aria-label="Filter"
        onKeyDown={(event) => event.preventDefault()}
      />
    </ChatPopup>,
  );
  const panel = screen.getByRole('dialog');

  expect(panel).toHaveFocus();
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
  fireEvent.keyDown(panel, { key: 'Escape', isComposing: true });
  expect(dismiss).not.toHaveBeenCalled();
  fireEvent.keyDown(panel, { key: 'Escape' });
  expect(dismiss).toHaveBeenCalledTimes(1);
  expect(anchor).toHaveFocus();
});

it('uses the latest callback for outside clicks and removes listeners on unmount', () => {
  const anchor = render(<button>Actions</button>).getByRole('button');
  const initial = vi.fn();
  const updated = vi.fn();
  const view = render(<ChatPopup anchor={anchor} dismiss={initial} />);

  view.rerender(<ChatPopup anchor={anchor} dismiss={updated} />);
  fireEvent.pointerDown(anchor);
  fireEvent.pointerDown(screen.getByRole('dialog'));
  expect(updated).not.toHaveBeenCalled();
  fireEvent.pointerDown(document.body);
  expect(initial).not.toHaveBeenCalled();
  expect(updated).toHaveBeenCalledTimes(1);
  view.unmount();
  fireEvent.pointerDown(document.body);
  expect(updated).toHaveBeenCalledTimes(1);
});
