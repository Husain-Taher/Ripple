import { defineContentScript } from 'wxt/sandbox';
import { perplexityAdapter } from '@ripple/adapters';
import { mountSiteBead } from '../lib/mountBead';

export default defineContentScript({
  matches: ['https://www.perplexity.ai/*'],
  cssInjectionMode: 'ui',
  main: (ctx) => mountSiteBead(ctx, perplexityAdapter),
});
