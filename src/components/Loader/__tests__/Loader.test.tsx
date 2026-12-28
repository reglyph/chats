import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { expect, it } from 'vitest';
import { Loader } from '../index.js';

it('keeps a single status while switching from initial history to older pages', () => {
  const ref = createRef<HTMLDivElement>();
  const { rerender } = render(<Loader ref={ref} className="shop" />);
  const status = screen.getByRole('status');

  expect(ref.current).toBe(status);
  expect(status).toHaveClass('rg-loader', 'rg-loader_skeleton', 'shop');
  expect(status).toHaveTextContent('Loading');

  rerender(<Loader compact label="Loading earlier messages" />);
  expect(screen.getByRole('status')).toBe(status);
  expect(status).toHaveClass('rg-loader_compact');
  expect(status).not.toHaveClass('rg-loader_skeleton');
  expect(status).toHaveTextContent('Loading earlier messages');
});

it('names custom content without adding a second placeholder', () => {
  render(
    <Loader label="Fetching orders" aria-live="off">
      <span aria-hidden="true">…</span>
    </Loader>,
  );
  const status = screen.getByRole('status', { name: 'Fetching orders' });

  expect(status).toHaveAttribute('aria-live', 'off');
  expect(status).not.toHaveClass('rg-loader_skeleton');
  expect(status).toHaveTextContent('…');
});
