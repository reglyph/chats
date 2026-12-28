import { createRef } from 'react';
import { render } from '@testing-library/react';
import { it, expect } from 'vitest';
import { MessageBody } from '../index.js';
import { Message } from '../../Message/index.js';
it('shares the compound implementation and forwards the ref and class name', () => {
  expect(Message.Body).toBe(MessageBody);
  const ref = createRef<HTMLDivElement>();

  render(
    <MessageBody ref={ref} className="custom">
      Hello
    </MessageBody>,
  );
  expect(ref.current).toHaveClass('rg-message__body', 'custom');
});
