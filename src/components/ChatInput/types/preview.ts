import type { ChatInputLabels } from './common.js';

export interface PreviewProps {
  id: string;
  labels: ChatInputLabels;
  disabled: boolean;
  onRemove?: () => void;
}
