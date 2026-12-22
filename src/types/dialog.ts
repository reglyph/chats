export type PresenceStatus = 'online' | 'offline' | 'dnd';
export interface DialogSummary {
  id: string;
  title: string;
  preview?: string;
  updatedAt?: string;
  avatarUrl?: string;
  unreadCount: number;
  status?: PresenceStatus;
}
