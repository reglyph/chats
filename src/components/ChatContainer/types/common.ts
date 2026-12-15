import type * as React from 'react';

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

export interface ChatContainerProps extends React.HTMLAttributes<HTMLElement> {
  theme?: ChatTheme;
  /** Select a matching background and foreground. CSS tokens can override either. */
  accent?: ChatAccent;
  style?: React.CSSProperties & {
    [token: `--rg-${string}`]: string | number | undefined;
  };
}
