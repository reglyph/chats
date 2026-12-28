import { createRef } from 'react';
import { render } from '@testing-library/react';
import { it, expect } from 'vitest';
import { MessageTime } from '../index.js';
import { Message } from '../../Message/index.js';
it('shares the compound implementation and forwards the ref and class name', () => {
  expect(Message.Time).toBe(MessageTime);
  const ref = createRef<HTMLTimeElement>();

  render(
    <MessageTime
      ref={ref}
      className="custom"
      dateTime="2026-01-02T03:04:00Z"
    />,
  );
  expect(ref.current).toHaveClass('rg-message__time', 'custom');
});
