import type * as React from 'react';
import type { ChatSettings } from '../settings.js';

export type ChatTheme = 'light' | 'dark';

export const chatAccents = [
  'red',
  'orange',
  'lime',
  'mint',
  'blue',
  'violet',
  'pink',
] as const;
export type ChatAccent = (typeof chatAccents)[number];

export interface ChatContainerProps
  extends React.HTMLAttributes<HTMLElement>, ChatSettings {
  /** Show the overlay on scrollable lists inside this chat. */
  withScrollbar?: boolean;
  theme?: ChatTheme;
  /** Select a matching background and foreground. CSS tokens can override either. */
  accent?: ChatAccent;
  style?: React.CSSProperties & {
    [token: `--rg-${string}`]: string | number | undefined;
  };
}
