import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';

const fromRoot = (path) =>
  fileURLToPath(new URL('../' + path, import.meta.url));

export default defineConfig({
  site: process.env.DOCS_SITE,
  devToolbar: { enabled: false },
  integrations: [
    react(),
    starlight({
      title: 'Reglyph Chats',
      description: 'Build a React chat with your own messages, styles and API.',
      favicon: '/spark.svg',
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/reglyph/chats',
        },
      ],
      components: {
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
            'customization/custom-components',
            'customization/unstyled-mode',
          ],
        },
        {
          label: 'HTML widget',
          badge: { text: 'Preview', variant: 'note' },
          items: [
            'html-widget/installation',
            'html-widget/configuration',
            'html-widget/javascript-api',
            'html-widget/events',
          ],
        },
        'playground',
        'migration',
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
