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
