import { createContext } from 'react';
import type { MessageListProps } from '../types/common.js';

// An inline body renderer may change on each keystroke. Deliver it directly
// to the bodies, leaving timestamps, attachments and actions intact.
export const BodyRenderer =
  createContext<MessageListProps['renderBody']>(undefined);
