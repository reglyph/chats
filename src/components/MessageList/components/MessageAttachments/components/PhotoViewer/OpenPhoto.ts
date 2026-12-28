import { createContext } from 'react';

export interface Preview {
  id: string;
  anchor: HTMLElement;
}

export const OpenPhoto = createContext<((preview: Preview) => void) | null>(
  null,
);
