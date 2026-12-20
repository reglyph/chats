import type * as React from 'react';
import type { PresenceStatus } from '../../Status/index.js';

export interface DialogSummary {
  id: string;
  title: string;
  preview?: string;
  updatedAt?: string;
  avatarUrl?: string;
  unreadCount: number;
  status?: PresenceStatus;
}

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
