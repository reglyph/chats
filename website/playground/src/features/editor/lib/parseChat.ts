import { parseExpression, type ParseError } from '@babel/parser';
import type { JSXElement, Node } from '@babel/types';
import * as React from 'react';
import {
  Avatar,
  chatAccents,
  ChatContainer,
  ChatHeader,
  ChatInput,
  Message,
  MessageList,
  Status,
} from '@reglyph/chats';
import type { ChatBindings } from '../../../components/Conversation/Conversation';
import type { InboxBindings } from './parseChats';

type Bindings = Readonly<Partial<ChatBindings & InboxBindings>>;
type Resolve<T = unknown> = (bindings: Bindings) => T;
type Check = (value: unknown) => boolean;
type Rule =
  | Check
  | 'node'
  | 'style'
  | { bind: keyof Bindings; literal?: Check | 'node' };
type Tag = {
  type: React.ElementType;
  props: Record<string, Rule>;
  required: string[];
  children?: boolean;
};

export const text: Check = (value) => typeof value === 'string';
export const flag: Check = (value) => typeof value === 'boolean';
const oneOf =
  (...options: string[]): Check =>
  (value) =>
    typeof value === 'string' && options.includes(value);
const size: Check = (value) =>
  typeof value === 'number'
    ? value <= 256
    : typeof value === 'string' && /^\d{1,3}(?:px|em|rem|%)$/.test(value);
const height: Check = (value) =>
  typeof value === 'number'
    ? value >= 0 && value <= 2000
    : typeof value === 'string' &&
      /^(?:auto|\d{1,4}(?:\.\d+)?(?:px|rem|em|%|vh|dvh|svh))$/.test(value);
const historySettings = {
  dateSeparators: (value: unknown) =>
    value === false || oneOf('relative', 'date')(value),
  messageAnimation: (value: unknown) =>
    value === false || oneOf('fade', 'slide', 'scale')(value),
};
const common = {
  'aria-label': text,
  'title': text,
  'dir': oneOf('auto', 'ltr', 'rtl'),
  'style': 'style',
} as const;

function leaf(
  type: React.ElementType,
  props: Record<string, Rule> = {},
  required: string[] = [],
): Tag {
  return { type, props, required };
}
function group(...args: Parameters<typeof leaf>): Tag {
  return { ...leaf(...args), children: true };
}

// Bind each host value only to the prop it belongs to.
const tags: Record<string, Tag> = {
  'ChatContainer': group(ChatContainer, {
    ...historySettings,
    timeZone: text,
    height,
    conversationId: (value) => text(value) || typeof value === 'number',
    className: oneOf('panel'),
    withScrollbar: flag,
    accent: { bind: 'accent', literal: oneOf(...chatAccents) },
    theme: { bind: 'theme', literal: oneOf('light', 'dark') },
  }),
  'ChatHeader': leaf(
    ChatHeader,
    {
      heading: 'node',
      subtitle: 'node',
      avatar: 'node',
      actions: { bind: 'settings', literal: 'node' },
    },
    ['heading'],
  ),
  'MessageList': leaf(
    MessageList,
    {
      messages: { bind: 'messages' },
      withReplies: flag,
      virtualize: flag,
      ...historySettings,
      withScrollbar: flag,
      formatTime: { bind: 'formatTime' },
      renderBody: { bind: 'renderBody' },
      renderMeta: { bind: 'renderMeta' },
    },
    ['messages'],
  ),
  'ChatInput': leaf(
    ChatInput,
    {
      value: { bind: 'draft' },
      defaultValue: text,
      autoFocus: flag,
      onValueChange: { bind: 'setDraft' },
      onSend: { bind: 'send' },
      renderSendButton: { bind: 'renderSendButton' },
      error: { bind: 'error', literal: text },
      disabled: { bind: 'disabled', literal: flag },
      readOnly: flag,
      withAttachments: flag,
      placeholder: text,
      sendLabel: text,
    },
    ['onSend'],
  ),
  'Avatar': leaf(
    Avatar,
    {
      name: text,
      src: { bind: 'avatar' },
      size,
      decorative: flag,
      variant: oneOf('circle', 'rounded', 'square'),
      fallback: 'node',
    },
    ['name'],
  ),
  'Status': leaf(Status, {
    status: oneOf('online', 'offline', 'dnd'),
    label: text,
    compact: flag,
  }),
  'Message': group(Message, { type: oneOf('incoming', 'outgoing', 'system') }, [
    'type',
  ]),
  'Message.Sender': leaf(Message.Sender, { name: text }, ['name']),
  'Message.Body': group(Message.Body),
  'Message.Meta': group(Message.Meta),
  'Message.Time': group(Message.Time, { dateTime: text }, ['dateTime']),
  'span': group('span', { className: oneOf('online') }),
  'br': leaf('br'),
  'div': group('div'),
  'strong': group('strong'),
  'b': group('b'),
  'i': group('i'),
  'em': group('em'),
  'small': group('small'),
};

function own<T>(table: Record<string, T>, key: string) {
  return Object.prototype.hasOwnProperty.call(table, key)
    ? table[key]
    : undefined;
}

export function fail(node: Node, reason: string): never {
  const pos = node.loc!.start;
  throw new Error(`Line ${pos.line}, column ${pos.column + 1}. ${reason}`);
}

function literal(node: Node) {
  switch (node.type) {
    case 'BooleanLiteral':
    case 'StringLiteral':
      return node.value;
    case 'NumericLiteral':
      if (!Number.isFinite(node.value)) fail(node, 'Use a finite number.');
      return node.value;
    case 'NullLiteral':
      return null;
    default:
      fail(node, 'Use a literal, a supported binding or JSX.');
  }
}

// Keep style overrides local to the preview. Only plain values can reach CSS.
const textStyles = new Set([
  'color',
  'backgroundColor',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'lineHeight',
  'letterSpacing',
  'textAlign',
  'textDecoration',
]);

const cssLiteral =
  /^(?:[a-z -]+|#[a-f0-9]{3,8}|\d{1,3}(?:\.\d+)?(?:px|rem|em|%)?|var\(--rg-[a-z0-9-]+\))$/i;
const safeCSS: Check = (value) =>
  typeof value === 'string'
    ? cssLiteral.test(value)
    : typeof value === 'number' && value <= 1000;
const tokens = new Map<string, keyof Bindings>([
  ['--rg-radius-message', 'radius'],
]);

function resolveProps(props: Map<string, Resolve>, bindings: Bindings) {
  const values: Record<string, unknown> = {};
  for (const [key, resolve] of props) values[key] = resolve(bindings);
  return values;
}

function style(node: Node): Resolve {
  if (node.type !== 'ObjectExpression')
    fail(node, 'Use an inline style object.');
  const fields = new Map<string, Resolve>();
  for (const entry of node.properties) {
    if (
      entry.type !== 'ObjectProperty' ||
      entry.computed ||
      entry.shorthand ||
      (entry.key.type !== 'Identifier' && entry.key.type !== 'StringLiteral')
    ) {
      fail(entry, 'Use plain style properties and literal values.');
    }
    const key =
      entry.key.type === 'Identifier' ? entry.key.name : entry.key.value;
    if (!/^--rg-[a-z][a-z0-9-]*$/.test(key) && !textStyles.has(key))
      fail(entry, `Unsupported style "${key}".`);
    if (fields.has(key)) fail(entry, `Duplicate style "${key}".`);
    const token = tokens.get(key);
    if (
      token &&
      entry.value.type === 'Identifier' &&
      entry.value.name === token
    ) {
      fields.set(key, (bindings) => bindings[token]);
    } else {
      const value = literal(entry.value);
      if (!safeCSS(value)) fail(entry.value, `Invalid CSS value for "${key}".`);
      fields.set(key, () => value);
    }
  }
  return (bindings) => resolveProps(fields, bindings);
}

function readValue(
  node: Node,
  rule: Rule,
  depth: number,
  inline: boolean,
): Resolve {
  if (node.type === 'JSXExpressionContainer')
    return readValue(node.expression, rule, depth, inline);
  if (typeof rule === 'object') {
    const { bind, literal: allowed } = rule;
    if (
      node.type === 'Identifier' &&
      (node.name === bind || (bind === 'send' && node.name === 'sendMessage'))
    )
      return (bindings) => bindings[bind];
    if (!allowed || node.type === 'Identifier')
      fail(node, `Use the {${bind}} binding here.`);
    rule = allowed;
  }
  if (rule === 'style') return style(node);
  if (node.type === 'JSXElement') {
    if (rule !== 'node') fail(node, 'JSX is not supported for this prop.');
    return element(node, depth + 1, inline);
  }
  const value = literal(node);
  if (rule !== 'node' && !rule(value)) fail(node, 'Invalid prop value.');
  return () => value;
}

function attributes(
  node: JSXElement,
  tag: string,
  rules: Record<string, Rule>,
  required: string[],
  depth: number,
) {
  const allowed: Record<string, Rule> = { ...common, ...rules };
  const props = new Map<string, Resolve>();
  for (const attr of node.openingElement.attributes) {
    if (attr.type !== 'JSXAttribute' || attr.name.type !== 'JSXIdentifier')
      fail(attr, 'Use plain props without spreads.');
    const key = attr.name.name;
    const rule = own(allowed, key);
    if (!rule) fail(attr, `Unsupported prop "${key}" on <${tag}>.`);
    if (props.has(key)) fail(attr, `Duplicate prop "${key}".`);

    if (
      attr.value == null &&
      rule !== flag &&
      !(typeof rule === 'object' && rule.literal === flag)
    )
      fail(attr, `Provide a value for "${key}".`);
    props.set(
      key,
      attr.value ? readValue(attr.value, rule, depth, true) : () => true,
    );
  }
  for (const key of required) {
    if (!props.has(key)) fail(node, `<${tag}> requires "${key}".`);
  }
  if (tag === 'ChatInput' && props.has('value')) {
    if (props.has('defaultValue')) fail(node, 'Choose value or defaultValue.');
    if (!props.has('onValueChange'))
      fail(node, 'Provide onValueChange with value, or use defaultValue.');
  }
  return props;
}

// The inbox keeps a mounted composer per contact. Compile its slot props
// with the same validation as the single-conversation renderer.
export function slot<Props>(
  node: JSXElement,
  tag: string,
  overrides: Record<string, Rule> = {},
  required = own(tags, tag)?.required ?? [],
) {
  const rules = { ...own(tags, tag)?.props, ...overrides };
  const props = attributes(node, tag, rules, required, 0);
  return (bindings: Bindings) => resolveProps(props, bindings) as Props;
}

function element(
  node: JSXElement,
  depth: number,
  inline = false,
): Resolve<React.ReactElement> {
  const { name } = node.openingElement;
  if (depth > 10) fail(node, 'Use at most 10 nested elements.');
  const tag =
    name.type === 'JSXIdentifier'
      ? name.name
      : name.type === 'JSXMemberExpression' &&
          name.object.type === 'JSXIdentifier'
        ? `${name.object.name}.${name.property.name}`
        : '';
  if ((tag === 'ChatContainer') !== (depth === 0))
    fail(node, 'Use ChatContainer only as the root element.');
  // Inline content such as a heading has no message history or composer state.
  if (inline && (tag === 'MessageList' || tag === 'ChatInput'))
    fail(node, `Use <${tag}> in the conversation, outside component props.`);
  const spec = own(tags, tag);
  if (!spec) fail(name, `Unsupported element <${tag}>.`);
  const props = attributes(node, tag, spec.props, spec.required, depth);

  const children: Resolve[] = [];
  for (const child of node.children) {
    if (
      child.type === 'JSXExpressionContainer' &&
      child.expression.type === 'JSXEmptyExpression'
    )
      continue;
    if (child.type === 'JSXText') {
      const text = child.value.includes('\n')
        ? child.value
            .trim()
            .split('\n')
            .map((line) => line.trim())
            .join(' ')
        : child.value;
      if (text) children.push(() => text);
    } else {
      children.push(readValue(child, 'node', depth, inline));
    }
  }
  if (children.length && !spec.children)
    fail(node, `<${tag}> cannot have children.`);
  if (!children.length && tag === 'Message.Time')
    fail(node, 'Add a time label to <Message.Time>.');
  return (bindings) =>
    React.createElement(
      spec.type,
      resolveProps(props, bindings),
      ...children.map((resolve) => resolve(bindings) as React.ReactNode),
    );
}

// Validate and capture the JSX once per edit. Only the host supplies runtime values.
export function parseRoot(source: string) {
  if (source.length > 8192)
    throw new Error('Line 1, column 1. Use at most 8192 characters.');
  let root: Node;
  try {
    root = parseExpression(source, { plugins: ['jsx'] });
  } catch (error) {
    const { loc, message } = error as ParseError;
    if (!loc) throw new Error('Line 1, column 1. Simplify the JSX structure.');
    throw new Error(
      `Line ${loc.line}, column ${loc.column + 1}. ${message.replace(/ \(\d+:\d+\)$/, '')}`,
    );
  }
  if (root.type !== 'JSXElement')
    fail(root, 'Start with a <ChatContainer> element.');
  return root;
}

export function parseChat(
  source: string,
): (bindings: ChatBindings) => React.ReactElement {
  return element(parseRoot(source), 0);
}
