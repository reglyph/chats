import { createContext } from 'react';
import type { ChatAccent, ChatTheme } from '../../types/appearance.js';

export const ChatAppearance = createContext<{
  theme: ChatTheme;
  accent?: ChatAccent;
}>({ theme: 'light' });

export const ScrollbarEnabled = createContext(true);
