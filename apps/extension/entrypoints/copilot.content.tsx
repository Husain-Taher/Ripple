import { defineContentScript } from 'wxt/sandbox';
import { copilotAdapter } from '@ripple/adapters';
import { mountSiteBead } from '../lib/mountBead';

export default defineContentScript({
  matches: ['https://copilot.microsoft.com/*'],
  cssInjectionMode: 'ui',
  main: (ctx) => mountSiteBead(ctx, copilotAdapter),
});
