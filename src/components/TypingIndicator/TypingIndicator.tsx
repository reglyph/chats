import * as React from 'react';
import { typingIndicator } from './typing-indicator/typing-indicator.js';
import type { TypingIndicatorProps } from './types/common.js';

export const TypingIndicator = React.forwardRef<
  HTMLDivElement,
  TypingIndicatorProps
>(({ className, ...rest }, ref) => (
  <div
    role="status"
    aria-atomic="true"
    {...rest}
    ref={ref}
    className={typingIndicator(null, className)}
  />
));

TypingIndicator.displayName = 'TypingIndicator';
