import type { Preview } from '@storybook/react';
import '../src/tokens/tokens.css';

const preview: Preview = {
  parameters: {
    layout: 'centered',
    backgrounds: { default: 'ground', values: [{ name: 'ground', value: '#F4F3EF' }, { name: 'app', value: '#F6F4EF' }] },
  },
  globalTypes: {
    direction: { defaultValue: 'rtl' },
  },
  decorators: [
    (Story) => {
      document.documentElement.dir = 'rtl';
      document.documentElement.lang = 'ar';
      return Story();
    },
  ],
};
export default preview;
