import type * as React from 'react';
import type { ChatSettings } from '../../ChatProvider/index.js';

import type { ChatTheme, ChatAccent } from '../../../types/appearance.js';

export * from '../../../types/appearance.js';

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
