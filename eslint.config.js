import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// Dependencies point inward: apps -> adapters -> application -> domain. Each block lists what a
// layer must not import; `npm run lint` fails when one does. See docs/ARCHITECTURE.md.
const adapters = [
  '@daybreak/articles-*',
  '@daybreak/feeds-*',
  '@daybreak/llm-*',
  '@daybreak/store-*',
  '@daybreak/notify-*',
  '@daybreak/job',
  '@daybreak/web',
]
const layer = (files, group, message) => ({
  files,
  ignores: ['**/*.test.{ts,tsx}'],
  rules: { 'no-restricted-imports': ['error', { patterns: [{ group, message }] }] },
})

export default tseslint.config(
  { ignores: ['**/dist', '**/node_modules', 'coverage', '**/.build'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
    },
  },
  // Pasted into Google Apps Script, which has no modules.
  {
    files: ['scripts/google-timer.js'],
    languageOptions: {
      sourceType: 'script',
      globals: {
        PropertiesService: 'readonly',
        ScriptApp: 'readonly',
        UrlFetchApp: 'readonly',
      },
    },
  },
  layer(
    ['packages/domain/**/*.ts'],
    ['@daybreak/*', 'node:*', 'zod', 'fast-xml-parser'],
    'domain is pure: it imports only its own files.',
  ),
  // The clock and the network are ports. Domain code gets the time as an argument.
  {
    files: ['packages/domain/**/*.ts', 'packages/application/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-globals': ['error', 'fetch', 'process'],
      'no-restricted-syntax': [
        'error',
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: 'Use Clock.',
        },
        {
          selector: "MemberExpression[object.name='Date'][property.name='now']",
          message: 'Use Clock.',
        },
      ],
    },
  },
  layer(
    ['packages/application/**/*.ts'],
    [...adapters, '@daybreak/contracts', 'node:*'],
    'application depends on domain only; reach the outside world through a port.',
  ),
  layer(
    ['packages/contracts/**/*.ts'],
    [...adapters, '@daybreak/application'],
    'contracts depends on domain only.',
  ),
  layer(
    ['packages/adapters/**/*.ts'],
    adapters,
    'an adapter never imports another adapter or an app.',
  ),
  { ...reactHooks.configs.flat.recommended, files: ['apps/web/**/*.{ts,tsx}'] },
  // Screens show the model; only data/ and main.tsx know that the paper is in Drive.
  layer(
    ['apps/web/src/{model,components,screens}/**/*.{ts,tsx}', 'apps/web/src/App.tsx'],
    [...adapters, '@daybreak/contracts', '**/data/*'],
    'reach the paper through the Library interface.',
  ),
)
