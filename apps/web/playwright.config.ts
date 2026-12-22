import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3457';

export default defineConfig({
	testDir: './tests/e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	reporter: [['list']],
	use: {
		baseURL,
		trace: 'on-first-retry',
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] },
		},
	],
	webServer: process.env.PLAYWRIGHT_BASE_URL
		? undefined
		: {
				command: 'node .output/server/index.mjs',
				url: `${baseURL}/auth/login`,
				reuseExistingServer: !process.env.CI,
				env: {
					NITRO_HOST: '127.0.0.1',
					NITRO_PORT: '3457',
					NUXT_PUBLIC_API_BASE:
						process.env.NUXT_PUBLIC_API_BASE ||
						'http://127.0.0.1:3001/api',
				},
			},
});
