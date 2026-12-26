import assert from 'node:assert/strict';
import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const quickChat = 'examples/tanstack-ws/QuickChat.tsx';
const previewsDir = 'website/src/examples';
const orderCard = 'website/playground/src/components/OrderCard/OrderCard.tsx';
const docs = 'website/src/content/docs';
const snippets = {
  'guides/support-widget.md': ['Help.tsx'],
  'guides/connecting-your-api.md': ['sendMessage.ts', 'toRow.ts'],
  'guides/error-handling.md': ['Composer.tsx'],
  'guides/in-app-chat.md': ['Inbox.tsx'],
  'customization/custom-components.mdx': ['OrderHistory.tsx'],
  'html-widget/javascript-api.md': ['startSupport.ts'],
};

// Use the same sources for the temporary release checkout and package tests.
export const exampleInputs = [
  quickChat,
  previewsDir,
  orderCard,
  ...Object.keys(snippets).map((file) => docs + '/' + file),
];

// Compile the displayed examples with the installed package and consumer's
// React types. The website itself resolves imports through source aliases.
export function copyDocumentationExamples(dir) {
  const readme = readFileSync(
    join(dir, 'node_modules/@reglyph/chats/README.md'),
    'utf8',
  );
  const quickStart = readme.match(/```tsx\r?\n([\s\S]*?)\r?\n```/);
  assert(quickStart, 'Missing the README React example');
  const demo = readFileSync(join(root, quickChat), 'utf8');
  assert.equal(
    quickStart[1].replaceAll('\r\n', '\n').trim(),
    demo.replaceAll('\r\n', '\n').trim(),
    'Keep the README aligned with the running HTTP demo',
  );
  writeFileSync(join(dir, 'Chat.tsx'), quickStart[1]);

  const examples = join(root, previewsDir);
  const previews = join(dir, 'previews');
  mkdirSync(previews);
  for (const file of readdirSync(examples)) {
    if (file.endsWith('.tsx'))
      copyFileSync(join(examples, file), join(previews, file));
  }
  copyFileSync(join(root, orderCard), join(dir, 'OrderCard.tsx'));

  for (const [file, names] of Object.entries(snippets)) {
    const source = readFileSync(join(root, docs, file), 'utf8');
    const blocks = new Map(
      Array.from(
        source.matchAll(
          /^```tsx? title="([\w-]+\.tsx?)"\r?\n([\s\S]*?)\r?\n```/gm,
        ),
        ([, name, code]) => [name, code],
      ),
    );
    for (const name of names) {
      assert(blocks.get(name), file + ' is missing ' + name);
      writeFileSync(join(dir, name), blocks.get(name));
    }
  }
}
