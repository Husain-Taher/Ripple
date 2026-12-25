import { defineContentScript } from 'wxt/sandbox';
import { geminiAdapter } from '@ripple/adapters';
import { mountSiteBead } from '../lib/mountBead';

export default defineContentScript({
  matches: ['https://gemini.google.com/*'],
  cssInjectionMode: 'ui',
  main: (ctx) => mountSiteBead(ctx, geminiAdapter),
});
