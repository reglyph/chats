import type { JSXElement } from '@babel/types';
import type { ReactNode } from 'react';
import type {
  ChatContainerProps,
  ChatHeaderProps,
  ChatInputProps,
  ChatSidebarProps,
  DialogListProps,
  MessageListProps,
  SearchProps,
} from '@reglyph/chats';
import { fail, flag, parseRoot, slot, text } from './parseChat';

export interface InboxBindings {
  scrollbar: boolean;
  query: string;
  setQuery: SearchProps['onValueChange'];
  matches: DialogListProps['items'];
  active: string;
  open: DialogListProps['onSelect'];
  filtered: boolean;
  renderCard: DialogListProps['renderCard'];
  heading: ReactNode;
  presence: ReactNode;
  portrait: ReactNode;
  actions: ReactNode;
  renderMessage: MessageListProps['renderMessage'];
  autoFocus: boolean;
  attachments: boolean;
}

function expectTag(node: JSXElement, tag: string) {
  const { name } = node.openingElement;
  if (name.type !== 'JSXIdentifier' || name.name !== tag)
    fail(name, `Expected <${tag}> here.`);
}

// Keep the two panes and the per-contact editor mounted while props change.
function children(node: JSXElement, ...names: string[]) {
  const elements: JSXElement[] = [];
  for (const child of node.children) {
    if (child.type === 'JSXText' && !child.value.trim()) continue;
    if (
      child.type === 'JSXExpressionContainer' &&
      child.expression.type === 'JSXEmptyExpression'
    )
      continue;
    if (child.type !== 'JSXElement' || elements.length >= names.length)
      fail(child, 'Unexpected child in this component.');
    expectTag(child, names[elements.length]);
    elements.push(child);
  }
  if (elements.length < names.length)
    fail(node, `Add <${names[elements.length]}> to this component.`);
  return elements;
}

export function parseChats(source: string) {
  const root = parseRoot(source);
  expectTag(root, 'ChatContainer');
  const [sidebar, thread] = children(root, 'ChatSidebar', 'ChatContainer');
  const [search, dialogs] = children(sidebar, 'Search', 'DialogList');
  const [header, list, input] = children(
    thread,
    'ChatHeader',
    'MessageList',
    'ChatInput',
  );
  for (const node of [search, dialogs, header, list, input]) children(node);

  return {
    container: slot<ChatContainerProps>(root, 'ChatContainer', {
      className: (value) => value === 'messenger',
      withScrollbar: { bind: 'scrollbar', literal: flag },
    }),
    sidebar: slot<ChatSidebarProps>(sidebar, 'ChatSidebar'),
    search: slot<SearchProps>(
      search,
      'Search',
      {
        placeholder: text,
        clearLabel: text,
        value: { bind: 'query' },
        onValueChange: { bind: 'setQuery' },
      },
      ['value', 'onValueChange'],
    ),
    dialogs: slot<DialogListProps>(
      dialogs,
      'DialogList',
      {
        items: { bind: 'matches' },
        activeId: { bind: 'active' },
        onSelect: { bind: 'open' },
        filtered: { bind: 'filtered' },
        formatTime: { bind: 'formatTime' },
        renderCard: { bind: 'renderCard' },
        withScrollbar: flag,
      },
      ['items', 'onSelect'],
    ),
    thread: slot<ChatContainerProps>(thread, 'ChatContainer', {
      className: (value) => value === 'chat-detail',
    }),
    header: slot<ChatHeaderProps>(header, 'ChatHeader', {
      heading: { bind: 'heading', literal: 'node' },
      subtitle: { bind: 'presence', literal: 'node' },
      avatar: { bind: 'portrait', literal: 'node' },
      actions: { bind: 'actions', literal: 'node' },
    }),
    list: slot<MessageListProps>(list, 'MessageList', {
      renderMessage: { bind: 'renderMessage' },
    }),
    input: slot<ChatInputProps>(input, 'ChatInput', {
      autoFocus: { bind: 'autoFocus', literal: flag },
      withAttachments: { bind: 'attachments', literal: flag },
    }),
  };
}

export type InboxLayout = ReturnType<typeof parseChats>;
