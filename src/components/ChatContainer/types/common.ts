import type * as React from 'react';

export type ChatTheme = 'light' | 'dark';

export interface ChatContainerProps extends React.HTMLAttributes<HTMLElement> {
  theme?: ChatTheme;
  style?: React.CSSProperties & {
    [token: `--rg-${string}`]: string | number | undefined;
  };
}
