import type * as React from 'react';

export interface AvatarGroupProps extends Omit<
  React.HTMLAttributes<HTMLSpanElement>,
  'dangerouslySetInnerHTML'
> {
  /** Maximum number of visible avatars before the overflow count. Defaults to three. */
  limit?: number;
  formatRemaining?: (count: number) => React.ReactNode;
}
