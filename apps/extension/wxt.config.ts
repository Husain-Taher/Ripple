import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'Ripple',
    description: 'Every AI reply uses something real. Ripple lets anyone see it in three seconds.',
    permissions: ['storage'],
    host_permissions: ['https://chatgpt.com/*', 'https://chat.openai.com/*'],
    optional_host_permissions: [
      'https://claude.ai/*',
      'https://gemini.google.com/*',
      'https://www.perplexity.ai/*',
      'https://copilot.microsoft.com/*',
      'https://chat.deepseek.com/*',
      'https://grok.com/*',
      'https://chat.mistral.ai/*',
      'https://poe.com/*',
      'https://*/*',
    ],
  },
});
