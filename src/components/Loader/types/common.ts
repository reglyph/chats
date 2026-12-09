import type * as React from 'react';

export interface LoaderProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'dangerouslySetInnerHTML'
> {
  /** Visible loading text. With custom children it names the status. */
  label?: string;
  /** Hide the placeholder bubbles and reduce the padding. */
  compact?: boolean;
}
