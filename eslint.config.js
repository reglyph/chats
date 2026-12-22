// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import { readdirSync } from 'node:fs';
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';

const components = readdirSync(new URL('./src/components/', import.meta.url), {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

export default defineConfig([
  ...components.map((name) => ({
    files: ['src/components/' + name + '/**/*.{ts,tsx}'],
    ignores: ['**/__tests__/**', '**/__stories__/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex:
                '^(?:[.][.]/)+(?:' +
                components.filter((other) => other !== name).join('|') +
                ')/(?!index[.]js$)',
              caseSensitive: true,
              message:
                'Import other components through their index.js entry point.',
            },
          ],
        },
      ],
    },
  })),
  globalIgnores([
    'dist/**',
    'playwright/.cache*/**',
    'playwright/report*/**',
    'playwright/test-results*/**',
  ]),
  {
    files: ['scripts/**/*.mjs', 'playwright/test-runner/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
  },
]);
