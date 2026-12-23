import { defineConfig } from '@playwright/test';

const PORT = 3002;

export default defineConfig({
    testDir: 'e2e',
    fullyParallel: true,
    workers: '25%',
    timeout: 10_000,
    use: {
        baseURL: `http://localhost:${PORT}`,
        viewport: { width: 1920, height: 1080 },
        colorScheme: 'dark',
        actionTimeout: 4_000,
        launchOptions: {
            executablePath: process.env.CHROMIUM_PATH,
            args: ['--enable-unsafe-swiftshader'],
        },
    },
    webServer: {
        command: `next build && next start -p ${PORT}`,
        port: PORT,
        timeout: 120_000,
    },
});
