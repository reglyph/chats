import { createRef } from 'react';
import { render } from '@testing-library/react';
import { it, expect } from 'vitest';
import { MessageMeta } from '../index.js';
import { Message } from '../../Message/index.js';
it('shares the compound implementation and forwards the ref and class name', () => {
  expect(Message.Meta).toBe(MessageMeta);
  const ref = createRef<HTMLDivElement>();

  render(
    <MessageMeta ref={ref} className="custom">
      Sent
    </MessageMeta>,
  );
  expect(ref.current).toHaveClass('rg-message__meta', 'custom');
});
