import type * as React from 'react';

export type PresenceStatus = 'online' | 'offline' | 'dnd';

export interface StatusProps extends Omit<
  React.HTMLAttributes<HTMLSpanElement>,
  'children' | 'dangerouslySetInnerHTML'
> {
  status?: PresenceStatus;
  label?: string;
  /** A decorative alternative to the built-in shape. */
  indicator?: React.ReactNode;
  /** Hide the text visually while preserving its accessible equivalent. */
  compact?: boolean;
}
