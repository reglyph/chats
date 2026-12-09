import * as React from 'react';
import { separator } from './separator/separator.js';
import type { SeparatorProps } from './types/common.js';

export const Separator = React.forwardRef<HTMLDivElement, SeparatorProps>(
  ({ className, ...rest }, ref) => (
    <div {...rest} ref={ref} className={separator(null, className)} />
  ),
);

Separator.displayName = 'Separator';
