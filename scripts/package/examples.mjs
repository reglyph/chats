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
const previewsDir = 'website/src/examples';
const readmeExamples = {
  'LocalChat.tsx': previewsDir + '/LocalChat.tsx',
  'Chat.tsx': 'examples/tanstack-ws/QuickChat.tsx',
};
const orderCard = 'website/playground/src/components/OrderCard/OrderCard.tsx';
const shadcn = 'examples/shadcn';
const docs = 'website/src/content/docs/';
const snippets = {
  'src/components/ChatInput/README.md': ['SupportInput.tsx'],
  [docs + 'guides/support-widget.md']: ['Help.tsx'],
  [docs + 'guides/connecting-your-api.md']: [
    'saveMessage.ts',
    'toRow.ts',
    'saved.ts',
  ],
  [docs + 'guides/error-handling.md']: ['Composer.tsx'],
  [docs + 'guides/in-app-chat.md']: ['Inbox.tsx'],
  [docs + 'customization/custom-components.mdx']: ['OrderHistory.tsx'],
  [docs + 'customization/shadcn.mdx']: ['OrderSupport.tsx'],
  [docs + 'html-widget/javascript-api.md']: ['startSupport.ts'],
};

// Use the same sources for the temporary release checkout and package tests.
export const exampleInputs = [
  ...Object.values(readmeExamples),
  previewsDir,
  orderCard,
  shadcn,
  ...Object.keys(snippets),
];

function blocks(source) {
  return new Map(
    Array.from(
      source.matchAll(
        /^```tsx? title="([\w-]+\.tsx?)"\r?\n([\s\S]*?)\r?\n```/gm,
      ),
      ([, name, code]) => [name, code.replaceAll('\r\n', '\n').trim()],
    ),
  );
}

// Compile the displayed examples with the installed package and consumer's
// React types. The website itself resolves imports through source aliases.
export function copyDocumentationExamples(dir) {
  const readme = blocks(
    readFileSync(join(dir, 'node_modules/@reglyph/chats/README.md'), 'utf8'),
  );

  for (const [name, file] of Object.entries(readmeExamples)) {
    const demo = readFileSync(join(root, file), 'utf8');

    assert.equal(
      readme.get(name),
      demo.replaceAll('\r\n', '\n').trim(),
      'Keep the README aligned with ' + file,
    );
    writeFileSync(join(dir, name), readme.get(name));
  }

  const examples = join(root, previewsDir);
  const previews = join(dir, 'previews');

  mkdirSync(previews);

  for (const file of readdirSync(examples)) {
    if (file.endsWith('.tsx'))
      copyFileSync(join(examples, file), join(previews, file));
  }

  copyFileSync(join(root, orderCard), join(dir, 'OrderCard.tsx'));
  const assets = join(dir, 'public/demos');

  mkdirSync(assets, { recursive: true });
  copyFileSync(
    join(root, 'src/components/Image/__stories__/landscape.svg'),
    join(assets, 'landscape.svg'),
  );

  // The host application supplies its own shadcn button module.
  for (const name of ['support-thread.tsx', 'support-thread.css'])
    copyFileSync(join(root, shadcn, name), join(dir, name));

  // Scope the CSS declaration to this local file. The NodeNext check must
  // still resolve the package's own stylesheet without Vite ambient types.
  writeFileSync(
    join(dir, 'shadcn.d.ts'),
    [
      "declare module '*/support-thread.css' {}",
      "declare module '@/components/ui/button' { export function buttonVariants(options: { className: string }): string; }",
    ].join('\n'),
  );

  for (const [file, names] of Object.entries(snippets)) {
    const source = blocks(readFileSync(join(root, file), 'utf8'));

    for (const name of names) {
      assert(source.get(name), file + ' is missing ' + name);
      writeFileSync(join(dir, name), source.get(name));
    }
  }
}
