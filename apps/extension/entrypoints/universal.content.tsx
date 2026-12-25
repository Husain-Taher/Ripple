import { defineContentScript } from 'wxt/sandbox';
import { universalAdapter } from '@ripple/adapters';
import { mountSiteBead } from '../lib/mountBead';

const DEDICATED_HOSTS = new Set([
  'chatgpt.com',
  'chat.openai.com',
  'claude.ai',
  'gemini.google.com',
  'www.perplexity.ai',
  'copilot.microsoft.com',
]);

export default defineContentScript({
  matches: [
    'https://chat.deepseek.com/*',
    'https://grok.com/*',
    'https://chat.mistral.ai/*',
    'https://poe.com/*',
  ],
  cssInjectionMode: 'ui',
  main: (ctx) => {
    if (DEDICATED_HOSTS.has(location.hostname)) return;
    if (!universalAdapter.healthy(document)) return;
    return mountSiteBead(ctx, universalAdapter);
  },
});
