import tseslint from 'typescript-eslint';

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/.expo/**',
      '**/coverage/**',
      '**/.turbo/**',
    ],
  },
  ...tseslint.configs.recommended,
  {
    files: ['apps/backend/src/core/**/*.ts', 'packages/shared/src/**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            '@nestjs/*',
            'typeorm',
            'ioredis',
            'redis',
            'minio',
            '@aws-sdk/*',
            '@sentry/*',
            'next',
            'next/*',
            'expo',
            'expo/*',
            'react',
            'react/*',
            'vitest',
            'vitest/*',
            '../../infrastructure/*',
            '../../presentation/*',
            '../infrastructure/*',
            '../presentation/*',
          ],
        },
      ],
    },
  },
  {
    files: ['apps/backend/src/**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
  },
];
