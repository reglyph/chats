import * as React from 'react';
import { loader } from './loader/loader.js';
import type { LoaderProps } from './types/common.js';

export const Loader = React.forwardRef<HTMLDivElement, LoaderProps>(
  ({ label = 'Loading', compact, children, className, ...rest }, ref) => (
    <div
      role="status"
      aria-label={children != null ? label : undefined}
      {...rest}
      ref={ref}
      className={loader(
        { compact, skeleton: !compact && children == null },
        className,
      )}
    >
      {children ?? label}
    </div>
  ),
);

Loader.displayName = 'Loader';
