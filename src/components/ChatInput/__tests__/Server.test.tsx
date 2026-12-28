// @vitest-environment node
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { ChatInput } from '../index.js';

it('renders an initial draft and excludes untrusted preview URLs without a DOM', () => {
  const html = renderToStaticMarkup(
    <ChatInput
      defaultValue="Check the receipt"
      onSend={() => {}}
      attachment={{
        state: 'ready',
        file: {
          id: 'file-77',
          name: 'receipt.png',
          size: 1200,
          kind: 'image',
          url: 'https://files.example.test/1',
        },
      }}
    />,
  );

  expect(html).toContain('Check the receipt');
  expect(html).toContain('receipt.png');
  expect(html).not.toContain('files.example.test');
});
