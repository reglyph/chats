import {
  attachment,
  field,
  filePolicy,
  invalid,
  message,
  messages,
  object,
} from '../../integration/reference/http/decode.js';
import type { SupportAdapter } from './types.js';

/** The host may be plain JavaScript. Check results before publishing them to React. */
export function checkedAdapter(host: SupportAdapter): SupportAdapter {
  return {
    idempotentSend: host.idempotentSend,
    async openSession(input) {
      const session = object(await host.openSession(input));
      return {
        viewerId: field(session.viewerId),
        dialogId: field(session.dialogId),
        filePolicy: filePolicy(session.filePolicy, false),
      };
    },
    async history(input) {
      const page = object(await host.history(input));
      return {
        items: messages(page.items, 'custom'),
        before: page.before === null ? null : field(page.before),
        after: field(page.after),
      };
    },
    async changes(input) {
      const page = object(await host.changes(input));
      return {
        items: messages(page.items, 'custom'),
        after: field(page.after),
      };
    },
    async send(input) {
      return message(await host.send(input), 'custom');
    },
    upload:
      host.upload &&
      (async (file, context) =>
        attachment(await host.upload!(file, context), 'custom')),
    download:
      host.download &&
      (async (input) => {
        const blob = await host.download!(input);
        if (!(blob instanceof Blob) || !blob.size) invalid();
        return blob;
      }),
    read: host.read?.bind(host),
    dispose: host.dispose?.bind(host),
  };
}
