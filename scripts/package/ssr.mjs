import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ChatContainer,
  ChatHeader,
  ChatInput,
  Image,
  MessageList,
} from '@reglyph/chats';

const html = renderToStaticMarkup(createElement(Image, { alt: 'Support' }));
assert.match(html, /<img\b[^>]*alt="Support"/);

const chat = renderToStaticMarkup(
  createElement(
    ChatContainer,
    { theme: 'dark' },
    createElement(ChatHeader, { heading: 'Orders' }),
    createElement(MessageList, {
      messages: [
        {
          id: '1',
          text: 'Your order is ready',
          type: 'incoming',
          createdAt: '2026-01-02T03:04:00.000Z',
          author: { id: 'agent', name: 'Alex' },
        },
      ],
    }),
    createElement(ChatInput, {
      value: 'Thanks',
      onValueChange() {},
      onSend() {},
    }),
  ),
);
assert.match(chat, /Orders/);
assert.match(chat, /Your order is ready/);
assert.match(chat, /<time\b[^>]*datetime="2026-01-02T03:04:00\.000Z"/i);
assert.match(chat, /<textarea\b[^>]*>Thanks<\/textarea>/);
