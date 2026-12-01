import config from '@caraj/config/eslint';

export default [
  ...config,
  {
    rules: {
      // NestJS relies on parameter decorators + DI; these are noisy/unsafe there.
      '@typescript-eslint/no-extraneous-class': 'off',
      // DI needs VALUE imports of injected classes (emitDecoratorMetadata); the
      // auto-fix would convert them to `import type` and break DI at runtime.
      '@typescript-eslint/consistent-type-imports': 'off',
    },
  },
];
