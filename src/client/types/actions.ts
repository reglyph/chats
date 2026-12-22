import type {
  SupportAdapter,
  AdapterError,
  RemoteMessage,
} from '../../types/index.js';
import type { Row } from './row.js';
import type { Dialog } from '../conversations/Dialog.js';
import type { Conversation } from './conversation.js';

export interface DialogActions {
  adapter: SupportAdapter;
  update(dialog: Dialog, patch: Partial<Conversation>): void;
  failed(
    dialog: Dialog,
    cause: unknown,
    handle: (failure: AdapterError) => void,
  ): void;
  merge(dialog: Dialog, items: RemoteMessage[]): Row[];
  replace(dialog: Dialog, row: Row, next: Row): void;
  updateFiles(dialog: Dialog): void;
}
