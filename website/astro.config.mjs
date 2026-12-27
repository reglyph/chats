import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import react from '@astrojs/react';
import tableLabels from './scripts/table-labels.mjs';

const fromRoot = (path) =>
  fileURLToPath(new URL('../' + path, import.meta.url));

export default defineConfig({
  site: process.env.DOCS_SITE,
  devToolbar: { enabled: false },
  markdown: { processor: unified({ rehypePlugins: [tableLabels] }) },
  integrations: [
    react(),
    starlight({
      title: 'Reglyph Chats',
      description: 'Build a React chat with your own messages, styles and API.',
      favicon: '/spark.svg',
      expressiveCode: {
        // The router replaces the article, including any stylesheet linked
        // inside it. Apply code and copy-button styles in the same frame.
        emitExternalStylesheet: false,
        themes: ['github-dark', 'github-light'],
        useStarlightUiThemeColors: true,
        styleOverrides: {
          borderRadius: '0.75rem',
          borderColor: 'var(--sl-color-hairline)',
          frames: {
            editorTabBarBackground: 'var(--sl-color-gray-6)',
            editorActiveTabIndicatorTopColor: 'var(--docs-brand)',
            terminalTitlebarBackground: 'var(--sl-color-gray-6)',
            tooltipSuccessBackground: 'var(--sl-color-gray-1)',
            tooltipSuccessForeground: 'var(--sl-color-black)',
          },
        },
      },
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/reglyph/chats',
        },
      ],
      components: {
        Head: './src/components/Head.astro',
        SiteTitle: './src/components/SiteTitle.astro',
        PageTitle: './src/components/PageTitle.astro',
        Hero: './src/components/Home.astro',
      },
      customCss: [
        '@reglyph/chats/styles.css',
        './src/styles/site.css',
        './src/styles/reference.css',
      ],
      sidebar: [
        {
          label: 'Getting started',
          items: [
            'getting-started/introduction',
            'getting-started/installation',
            'getting-started/react-quick-start',
            'getting-started/html-quick-start',
          ],
        },
        {
          label: 'Guides',
          items: [
            'guides/in-app-chat',
            'guides/support-widget',
            'guides/connecting-your-api',
            'guides/api-reference',
            'guides/message-history',
            'guides/attachments',
            'guides/error-handling',
          ],
        },
        {
          label: 'Components',
          items: [{ autogenerate: { directory: 'components' } }],
        },
        {
          label: 'Customization',
          items: [
            'customization/themes',
            'customization/css-variables',
            'customization/shadcn',
            'customization/custom-components',
            'customization/unstyled-mode',
          ],
        },
        {
          label: 'HTML widget',
          items: [
            'html-widget/installation',
            'html-widget/configuration',
            'html-widget/http-api',
            'html-widget/javascript-api',
            'html-widget/events',
          ],
        },
        'playground',
        'changelog',
      ],
    }),
    mdx({ gfm: true, optimize: true }),
  ],
  vite: {
    // The local library imports this dependency outside the website root.
    optimizeDeps: { include: ['@bem-react/classname'] },
    plugins: [
      {
        name: 'demo-index-pages',
        // Astro dev serves files in public/ by exact name, unlike a static host.
        configureServer(server) {
          server.middlewares.use((request, _response, next) => {
            request.url = request.url?.replace(
              /^\/demos\/(widget|playground)\/(?=\?|$)/,
              '$&index.html',
            );
            next();
          });
        },
      },
    ],
    resolve: {
      alias: [
        { find: /^@reglyph\/chats$/, replacement: fromRoot('src/index.ts') },
        {
          find: /^@reglyph\/chats\/styles\.css$/,
          replacement: fromRoot('styles/styles.scss'),
        },
      ],
      dedupe: ['react', 'react-dom'],
    },
    server: { fs: { allow: [fromRoot('.')] } },
  },
});
