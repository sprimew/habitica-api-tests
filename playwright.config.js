const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: '.',
  use: { baseURL: 'http://localhost:3000/api/health', screenshot: 'only-on-failure', headless: true },
  reporter: [['list'], ['html', { open: 'never' }]],
  webServer: { command: 'node server.js', url: 'http://localhost:3000/api/health', reuseExistingServer: true }
});
