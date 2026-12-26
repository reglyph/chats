import component from '../../../../examples/shadcn/support-thread.tsx?raw';
import styles from '../../../../examples/shadcn/support-thread.css?raw';
import { version } from '../../../../package.json';

// The guide and the registry item use the same editable source files.
export function GET() {
  return Response.json({
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: 'support-thread',
    type: 'registry:block',
    title: 'Support thread',
    description:
      'A conversation with local drafts, replies and a shadcn send button.',
    dependencies: ['@reglyph/chats@^' + version],
    registryDependencies: ['button'],
    files: [
      {
        path: 'examples/shadcn/support-thread.tsx',
        type: 'registry:component',
        target: '@components/support-thread.tsx',
        content: component,
      },
      {
        path: 'examples/shadcn/support-thread.css',
        type: 'registry:file',
        target: '@components/support-thread.css',
        content: styles,
      },
    ],
  });
}
