import type * as React from 'react';
import type {
  ChatAccent,
  ChatContainerProps,
  ChatTheme,
} from '../../ChatContainer/index.js';

export interface SupportWidgetLabels {
  open: string;
  minimize: string;
  panel: string;
  unread: (count: number) => string;
}

export interface LauncherRenderProps {
  open: boolean;
  unreadCount: number;
  /** Spread onto a button to preserve focus restoration, naming and activation. */
  buttonProps: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    ref: React.Ref<HTMLButtonElement>;
  };
  defaultNode: React.ReactElement;
}

export interface SupportWidgetProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'dangerouslySetInnerHTML'
> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unreadCount?: number;
  /** Position inside the nearest positioned ancestor instead of the viewport. */
  embedded?: boolean;
  theme?: ChatTheme;
  accent?: ChatAccent;
  style?: ChatContainerProps['style'];
  labels?: Partial<SupportWidgetLabels>;
  renderLauncher?: (props: LauncherRenderProps) => React.ReactNode;
}
