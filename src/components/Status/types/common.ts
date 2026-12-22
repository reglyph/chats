import type * as React from 'react';

import type { PresenceStatus } from '../../../types/dialog.js';

export type { PresenceStatus } from '../../../types/dialog.js';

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
