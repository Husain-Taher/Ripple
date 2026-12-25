import { defineContentScript } from 'wxt/sandbox';
import { claudeAdapter } from '@ripple/adapters';
import { mountSiteBead } from '../lib/mountBead';

export default defineContentScript({
  matches: ['https://claude.ai/*'],
  cssInjectionMode: 'ui',
  main: (ctx) => mountSiteBead(ctx, claudeAdapter),
});
