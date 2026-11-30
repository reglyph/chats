import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Image } from '@reglyph/chats';

const html = renderToStaticMarkup(createElement(Image, { alt: 'Support' }));
assert.match(html, /<img\b[^>]*alt="Support"/);
