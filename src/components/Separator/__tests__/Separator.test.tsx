import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { expect, it } from 'vitest';
import { Separator } from '../index.js';

it('preserves the host’s date markup and accepts arbitrary markers', () => {
  const ref = createRef<HTMLDivElement>();
  const { rerender } = render(
    <Separator className="day" ref={ref} data-day="2026-01-03">
      <time dateTime="2026-01-03">Saturday</time>
    </Separator>,
  );

  expect(ref.current).toHaveClass('rg-separator', 'day');
  expect(ref.current).toHaveAttribute('data-day', '2026-01-03');
  expect(screen.getByText('Saturday')).toHaveAttribute(
    'datetime',
    '2026-01-03',
  );

  rerender(
    <Separator>
      <strong>Unread</strong>
    </Separator>,
  );
  expect(screen.getByText('Unread').tagName).toBe('STRONG');
});
