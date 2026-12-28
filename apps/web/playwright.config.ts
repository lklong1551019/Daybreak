import { defineConfig } from '@playwright/test'

// The built page in real Chrome, with the invented paper. Uses the Chrome already installed.
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: true,
  use: { baseURL: 'http://localhost:4173/Daybreak/app/', channel: 'chrome' },
  projects: [
    { name: 'computer', use: { viewport: { width: 1280, height: 900 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
  webServer: {
    command: 'npx vite build && npx vite preview',
    env: { VITE_GOOGLE_CLIENT_ID: 'e2e' },
    url: 'http://localhost:4173/Daybreak/app/',
    reuseExistingServer: false,
  },
})
