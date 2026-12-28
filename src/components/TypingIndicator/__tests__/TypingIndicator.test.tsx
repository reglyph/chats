import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { expect, it } from 'vitest';
import { TypingIndicator } from '../index.js';

it('keeps one live region across activity changes and idles with no label', () => {
  const ref = createRef<HTMLDivElement>();
  const { rerender } = render(<TypingIndicator ref={ref} className="hint" />);
  const status = screen.getByRole('status');

  expect(ref.current).toBe(status);
  expect(status).toHaveClass('rg-typing-indicator', 'hint');
  expect(status).toHaveAttribute('aria-atomic', 'true');
  expect(status).toBeEmptyDOMElement();

  rerender(
    <TypingIndicator>
      <strong>Alex</strong> is typing…
    </TypingIndicator>,
  );
  expect(screen.getByRole('status')).toBe(status);
  expect(status).toHaveTextContent('Alex is typing…');

  rerender(<TypingIndicator aria-live="off" />);
  expect(status).toBeEmptyDOMElement();
  expect(status).toHaveAttribute('aria-live', 'off');
});
