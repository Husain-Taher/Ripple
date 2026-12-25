import { defineContentScript } from 'wxt/sandbox';
import { chatgptAdapter } from '@ripple/adapters';
import { mountSiteBead } from '../lib/mountBead';

export default defineContentScript({
  matches: ['https://chatgpt.com/*', 'https://chat.openai.com/*'],
  cssInjectionMode: 'ui',
  main: (ctx) => mountSiteBead(ctx, chatgptAdapter),
});
