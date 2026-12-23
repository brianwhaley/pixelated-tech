import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { pixelatedConfigFail } from '../test/test-data';

const fakeConfig = {
	integrations: {
		nextAuth: { ['secret']: pixelatedConfigFail.integrations!.nextAuth!.secret },
		google: {
			['client_id']: pixelatedConfigFail.integrations!.google!.client_id,
			['client_secret']: pixelatedConfigFail.integrations!.google!.client_secret,
		},
	},
};

describe('admin authentication helpers', () => {
	beforeEach(() => {
		vi.resetModules();
		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('returns OAuth credentials from pixelated config', async () => {
		vi.doMock('../components/config/config', () => ({
			getFullPixelatedConfig: () => fakeConfig,
		}));

		const { getNextAuthCredentials, getGoogleOAuthCredentials } = await import('../components/foundation/auth/authentication');

		expect(getNextAuthCredentials()).toEqual({ secret: pixelatedConfigFail.integrations!.nextAuth!.secret });
		expect(getGoogleOAuthCredentials()).toEqual({
			clientId: pixelatedConfigFail.integrations!.google!.client_id,
			clientSecret: pixelatedConfigFail.integrations!.google!.client_secret,
		});
	});

	it('throws when nextAuth.secret is missing', async () => {
		vi.doMock('../components/config/config', () => ({
			getFullPixelatedConfig: () => ({
				integrations: {
					google: {
						['client_id']: pixelatedConfigFail.integrations!.google!.client_id,
						['client_secret']: pixelatedConfigFail.integrations!.google!.client_secret,
					},
				},
			}),
		}));

		const mod = await import('../components/foundation/auth/authentication');
		expect(() => mod.getNextAuthCredentials()).toThrow('nextAuth.secret not configured in pixelated.config.json');
	});

	it('throws when Google OAuth credentials are missing', async () => {
		vi.doMock('../components/config/config', () => ({
			getFullPixelatedConfig: () => ({
				integrations: {
					nextAuth: { ['secret']: pixelatedConfigFail.integrations!.nextAuth!.secret },
				},
			}),
		}));

		const mod = await import('../components/foundation/auth/authentication');
		expect(() => mod.getGoogleOAuthCredentials()).toThrow('Google OAuth credentials not configured in pixelated.config.json');
	});
});
