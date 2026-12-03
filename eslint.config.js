import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

export default [
  { ignores: ['dist'] },
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      'no-unused-vars': ['warn', { varsIgnorePattern: '^[A-Z_]', argsIgnorePattern: '^_' }],
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      // Module boundaries: features talk to each other only through their index.js
      'no-restricted-imports': ['error', { patterns: [{ group: ['@/features/*/*'], message: 'Import from the feature index (e.g. @/features/progress), not its internals.' }] }],
    },
  },
  {
    // a feature may import its own internals with relative paths; pages are composed in app/router
    files: ['src/app/**/*.{js,jsx}', 'tests/**/*.{js,jsx}'],
    rules: { 'no-restricted-imports': 'off' },
  },
];
