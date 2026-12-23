import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:3167';

export default defineConfig({
    testDir: './tests/browser',
    snapshotPathTemplate: '{testDir}/references/{arg}{ext}',
    forbidOnly: !!process.env.CI,
    workers: 1,
    timeout: 35_000,
    expect: { timeout: 7000 },
    use: {
        baseURL,
        viewport: { width: 1440, height: 900 },
        reducedMotion: 'reduce',
        colorScheme: 'light',
        trace: 'retain-on-failure',
    },
    projects: [
        { name: 'chromium', use: { browserName: 'chromium' } },
        { name: 'firefox', use: { browserName: 'firefox' } },
        { name: 'webkit', use: { browserName: 'webkit' } },
    ],
    webServer: {
        command: 'npm run start -- -H 127.0.0.1 -p 3167',
        url: baseURL,
        reuseExistingServer: false,
    },
});
