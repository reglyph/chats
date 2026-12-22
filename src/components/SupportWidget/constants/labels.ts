import type { SupportWidgetLabels } from '../types/common.js';

export const defaults: SupportWidgetLabels = {
  open: 'Open support',
  minimize: 'Minimize support',
  panel: 'Support chat',
  unread: (count) =>
    count === 1 ? '1 unread message' : `${count} unread messages`,
};
