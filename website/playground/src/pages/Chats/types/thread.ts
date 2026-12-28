import { type SendPayload } from '@reglyph/chats';
import { type Contact } from '../data/chatsData';
import { type InboxLayout } from '../../../features/editor/lib/parseChats';
import { type Config } from '../config/appearance';

export interface ThreadProps {
  person: Contact;
  config: Config;
  layout: InboxLayout;
  hidden: boolean;
  autoFocus: boolean;
  back: (keyboard: boolean) => void;
  update: (patch: Partial<Contact>) => void;
  send: (draft: SendPayload) => void;
}
