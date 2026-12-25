import React from 'react';
import type { Preview } from '@storybook/react';
import '../src/tokens/tokens.css';

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Ripple color theme',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: 'light',
  },
  decorators: [
    (Story, context) => {
      const theme = (context.globals.theme as 'light' | 'dark') ?? 'light';
      return React.createElement(
        'div',
        {
          'data-theme': theme,
          className: 'ripple-root',
          style: {
            padding: 24,
            minHeight: '100vh',
            boxSizing: 'border-box',
          },
        },
        React.createElement(Story),
      );
    },
  ],
};

export default preview;
