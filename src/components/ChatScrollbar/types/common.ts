import type * as React from 'react';

export interface ChatScrollbarProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Show an overlay on hover. Scrolling stays enabled when false. */
  withScrollbar?: boolean;
  style?: React.CSSProperties & {
    [token: `--rg-scrollbar-${string}`]: string | number | undefined;
  };
}
