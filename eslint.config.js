import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import i18next from 'eslint-plugin-i18next';
import prettier from 'eslint-config-prettier';

// The one rule of eslint-plugin-react that was missed when ESLint learned JSX itself: elements of a list have a key.
const key = {
  create: (context) => ({
    'CallExpression[callee.property.name=/^(map|flatMap)$/] > ArrowFunctionExpression'({ body }) {
      const made = body.type === 'BlockStatement' ? body.body.filter((s) => s.type === 'ReturnStatement').map((s) => s.argument) : [body];
      for (const el of made)
        if (el?.type === 'JSXFragment' || (el?.type === 'JSXElement' && !el.openingElement.attributes.some((a) => a.name?.name === 'key')))
          context.report({ node: el, message: 'An element of a list needs a key.' });
    },
  }),
};

export default [
  { ignores: ['dist/', 'dev-dist/', 'node_modules/', 'coverage/', 'e2e-results/'] },
  js.configs.recommended,
  reactHooks.configs.flat.recommended,
  prettier,
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: { ...globals.browser }, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { i18next, signal: { rules: { key } } },
    rules: {
      // Screens are built from our own pieces, which know how they join (AGENTS.md, invariant 12).
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@mui/material',
              importNames: [
                'Card',
                'CardActionArea',
                'CardActions',
                'CardContent',
                'CardHeader',
                'Chip',
                'Paper',
                'Tab',
                'Tabs',
                'ToggleButton',
                'ToggleButtonGroup',
              ],
              message: 'Use Hero, Badge and Tiles (shared/components/cards.jsx), Rows, Row, Blocks, Block, Section and Facts (pieces.jsx), and Segments.',
            },
          ],
        },
      ],
      'signal/key': 'error',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
      'i18next/no-literal-string': [
        'error',
        { mode: 'jsx-text-only', 'jsx-attributes': { include: ['label', 'placeholder', 'title', 'aria-label', 'helperText'] } },
      ],
    },
  },
  {
    files: ['**/*.test.{js,jsx}', 'src/test/**', 'e2e/**', 'scripts/**', '*.config.js'],
    languageOptions: { globals: { ...globals.node, ...globals.vitest } },
    rules: { 'i18next/no-literal-string': 'off' },
  },
];
