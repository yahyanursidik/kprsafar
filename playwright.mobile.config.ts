import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';

// Touch profiles run in desktop engines. Hardware performance still needs a real phone.
export default defineConfig({
  ...base,
  testMatch: '**/*.mobile.ts',
  timeout: 75000,
  workers: 1,
  outputDir: 'test-results/mobile',
  use: {
    baseURL: base.use?.baseURL,
    screenshot: 'only-on-failure',
    reducedMotion: 'no-preference',
  },
  projects: [
    {
      name: 'Pixel 7',
      use: {
        ...devices['Pixel 7'],
        browserName: 'chromium',
        launchOptions: {
          args: [
            '--autoplay-policy=user-gesture-required',
            ...(process.platform === 'darwin'
              ? ['--enable-gpu', '--use-angle=metal']
              : ['--enable-unsafe-swiftshader']),
          ],
          ...(process.platform === 'darwin' ? { channel: 'chromium' } : {}),
        },
      },
    },
    { name: 'iPhone 13', use: { ...devices['iPhone 13'], browserName: 'webkit' } },
  ],
});
