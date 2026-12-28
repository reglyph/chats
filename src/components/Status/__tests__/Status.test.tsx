import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { expect, it } from 'vitest';
import { Status } from '../index.js';

it('omits empty presence and pairs every shape with text', () => {
  const { container, rerender } = render(<Status />);

  expect(container).toBeEmptyDOMElement();

  for (const [status, label] of [
    ['online', 'Online'],
    ['offline', 'Offline'],
    ['dnd', 'Do not disturb'],
  ] as const) {
    rerender(<Status status={status} />);
    expect(screen.getByText(label)).toBeVisible();
    expect(container.querySelector('[aria-hidden="true"]')).toHaveClass(
      'rg-status__indicator_state_' + status,
    );
  }
});

it('preserves a compact status in the card name and accepts custom parts', () => {
  const ref = createRef<HTMLSpanElement>();

  render(
    <button type="button">
      Taylor{' '}
      <Status
        ref={ref}
        status="dnd"
        compact
        label="In a call"
        indicator="Phone"
        className="presence"
      />
    </button>,
  );
  expect(ref.current).toHaveClass('rg-status', 'rg-status_compact', 'presence');
  expect(screen.getByRole('button')).toHaveAccessibleName('Taylor In a call');
  expect(screen.getByText('Phone')).toHaveAttribute('aria-hidden', 'true');
});
