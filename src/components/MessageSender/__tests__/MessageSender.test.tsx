import { createRef } from 'react';
import { render } from '@testing-library/react';
import { it, expect } from 'vitest';
import { MessageSender } from '../index.js';
import { Message } from '../../Message/index.js';
it('shares the compound implementation and forwards the ref and class name', () => {
  expect(Message.Sender).toBe(MessageSender);
  const ref = createRef<HTMLSpanElement>();

  render(<MessageSender ref={ref} className="custom" name="Alex" />);
  expect(ref.current).toHaveClass('rg-message__sender', 'custom');
});
