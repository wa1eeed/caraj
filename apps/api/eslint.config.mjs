import config from '@caraj/config/eslint';

export default [
  ...config,
  {
    rules: {
      // NestJS relies on parameter decorators + DI; these are noisy there.
      '@typescript-eslint/no-extraneous-class': 'off',
    },
  },
];
