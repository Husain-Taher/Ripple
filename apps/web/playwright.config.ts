import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://localhost:4181',
  },
  webServer: {
    command: 'npx vite --port 4181 --strictPort',
    url: 'http://localhost:4181',
    reuseExistingServer: false,
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: 30000,
  },
});
