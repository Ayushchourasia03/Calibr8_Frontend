import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

// A component used in JSX but never imported only fails when that page is opened, and no-undef does not look at JSX.
const jsxNoUndef = {
  create: (context) => ({
    JSXOpeningElement(node) {
      let id = node.name;
      while (id.type === 'JSXMemberExpression') id = id.object;
      if (id.type !== 'JSXIdentifier' || (node.name === id && /^[a-z]/.test(id.name))) return;
      for (let scope = context.sourceCode.getScope(node); scope; scope = scope.upper) if (scope.set.has(id.name)) return;
      context.report({ node: id, message: `'${id.name}' is not defined.` });
    },
  }),
};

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
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh, local: { rules: { 'jsx-no-undef': jsxNoUndef } } },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      'local/jsx-no-undef': 'error',
      // JSX-only names (icon: I, as: As) count as unused without eslint-plugin-react, so capitals are ignored
      'no-unused-vars': ['warn', { varsIgnorePattern: '^[A-Z_]', argsIgnorePattern: '^[A-Z_]' }],
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      // Module boundaries: features talk to each other only through their index.js
      'no-restricted-imports': ['error', { patterns: [{ group: ['@/features/*/*'], message: 'Import from the feature index (e.g. @/features/progress), not its internals.' }] }],
    },
  },
  {
    // Colours come from the tokens in src/styles, so every theme and both modes can change them.
    files: ['src/**/*.jsx'],
    ignores: [
      'src/features/landing/**', // its own art direction
      'src/components/layout/scene/**', // drawings: a red car is red in every theme
      'src/components/{ui/BrandIcons,ui/Badges,layout/Logo}.jsx', // brand marks, the gold coin
      'src/features/store/**', 'src/features/attempts/CodeEditor.jsx', // previews of other themes; Monaco needs hex fallbacks
      'src/features/tracks/**', // company brand colours
      'src/features/social/{ProfilePage,RankingsPage}.jsx', // the share image is a fixed picture; gold, silver and bronze
    ],
    rules: {
      'no-restricted-syntax': ['error', ...['Literal[value', 'TemplateElement[value.raw'].map((node) => ({
        selector: `${node}=/#[0-9a-fA-F]{3}([0-9a-fA-F]{3}([0-9a-fA-F]{2})?)?\\b|\\brgba?\\(/]`,
        message: 'Use a colour token (text-success, bg-card, var(--accent)…) instead of a fixed colour.',
      }))],
    },
  },
  {
    // small hooks, constants and helpers that live beside the component they belong to
    files: [
      'src/app/router.jsx', 'src/theme/ThemeProvider.jsx', 'src/components/layout/AppShell.jsx', 'src/components/ui/{Icon,Toast}.jsx',
      'src/features/attempts/SolvePage.jsx', 'src/features/today/DailyPractice.jsx', 'src/features/problems/parts.jsx', 'src/features/landing/{IntroSplash,LandingParts}.jsx',
    ],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    // a feature may import its own internals with relative paths; pages are composed in app/router
    files: ['src/app/**/*.{js,jsx}', 'tests/**/*.{js,jsx}'],
    rules: { 'no-restricted-imports': 'off' },
  },
];
