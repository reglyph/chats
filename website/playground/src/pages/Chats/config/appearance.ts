import type { Appearance } from '../../../components/Toolbar/Toolbar';

export const switches = {
  avatars: 'Avatars',
  previews: 'Message previews',
  typing: 'Typing indicator',
  scrollbar: 'Scrollbar',
  attachments: 'Attachments',
  autoFocus: 'Focus input on open',
  disabled: 'Disable input',
} as const;
export type Config = Appearance & Record<keyof typeof switches, boolean>;
export const defaults: Config = {
  theme: 'light',
  accent: 'pink',
  radius: 8,
  timestamps: true,
  receipts: true,
  avatars: true,
  previews: true,
  typing: true,
  scrollbar: true,
  attachments: true,
  autoFocus: true,
  disabled: false,
};
