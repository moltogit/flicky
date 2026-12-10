import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import boundaries from 'eslint-plugin-boundaries';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
      'node_modules/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
  },
  {
    files: ['**/*.ts'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: { boundaries },
    settings: {
      'boundaries/legacy-warnings': false,
      'import/resolver': {
        typescript: {
          alwaysTryTypes: true,
        },
      },
      'boundaries/elements': [
        { type: 'core', pattern: 'src/core/**' },
        { type: 'application', pattern: 'src/application/**' },
        { type: 'adapters', pattern: 'src/adapters/**' },
        { type: 'schemas', pattern: 'src/schemas/**' },
        { type: 'composition', pattern: 'src/composition/**' },
      ],
      'boundaries/ignore': ['**/*.test.ts', '**/*.spec.ts'],
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            {
              from: { element: { type: 'core' } },
              allow: [{ to: { element: { type: 'core' } } }],
            },
            {
              from: { element: { type: 'application' } },
              allow: [
                { to: { element: { type: 'core' } } },
                { to: { element: { type: 'application' } } },
              ],
            },
            {
              from: { element: { type: 'adapters' } },
              allow: [
                { to: { element: { type: 'core' } } },
                { to: { element: { type: 'application' } } },
                { to: { element: { type: 'adapters' } } },
                { to: { element: { type: 'schemas' } } },
              ],
            },
            {
              from: { element: { type: 'composition' } },
              allow: [
                { to: { element: { type: 'core' } } },
                { to: { element: { type: 'application' } } },
                { to: { element: { type: 'adapters' } } },
                { to: { element: { type: 'schemas' } } },
                { to: { element: { type: 'composition' } } },
              ],
            },
          ],
        },
      ],
    },
  },
  prettier,
);
