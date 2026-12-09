import type * as React from 'react';
import type { MessageType } from '../../Message/index.js';

export interface MessageGroupProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'dangerouslySetInnerHTML'
> {
  /** Positions the shared avatar at the inline start or end. */
  type?: Exclude<MessageType, 'system'>;
  avatar?: React.ReactNode;
}
