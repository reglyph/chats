export { Message } from './Message.js';

export { createLocalAttachment } from '../../shared/attachments/utils/file.js';

export {
  MessageSender,
  type MessageSenderProps,
} from '../MessageSender/index.js';

export { MessageBody, type MessageBodyProps } from '../MessageBody/index.js';

export { MessageMeta, type MessageMetaProps } from '../MessageMeta/index.js';

export { MessageTime, type MessageTimeProps } from '../MessageTime/index.js';

export type { MessageType, MessageProps } from './types/common.js';

export type {
  Attachment,
  DraftAttachment,
  FilePolicy,
  Quote,
} from '../../types/index.js';
