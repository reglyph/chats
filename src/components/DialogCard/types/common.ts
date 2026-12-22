import type { DialogSummary } from '../../../types/dialog.js';
import type * as React from 'react';

export interface DialogCardProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'dangerouslySetInnerHTML' | 'onSelect'
> {
  item: DialogSummary;
  active?: boolean;
  onSelect?: (id: string) => void;
  avatar?: React.ReactNode;
  status?: React.ReactNode;
  badge?: React.ReactNode;
  /** Delivery indicator at the end of the preview when there is no unread count. */
  receipt?: React.ReactNode;
  /** A conversation-specific error replaces the preview. */
  error?: React.ReactNode;
  formatTime?: (iso: string) => React.ReactNode;
  formatUnread?: (count: number) => string;
}

export type { DialogSummary } from '../../../types/dialog.js';
