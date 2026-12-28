import * as React from 'react';
import type { ChatInputLabels } from '../types/common.js';

export interface ComposerScope {
  field: { readonly current: HTMLTextAreaElement | null };
  labels: Required<ChatInputLabels>;
  locked: boolean;
  replyId: string;
  fileId: string;
  errorId: string;
}

export const ComposerContext = React.createContext<ComposerScope | null>(null);

export function useComposerContext() {
  const scope = React.useContext(ComposerContext);

  if (!scope) throw new Error('ChatInput parts require a ComposerRoot.');

  return scope;
}
