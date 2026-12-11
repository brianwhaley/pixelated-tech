import { beforeEach, describe, expect, it, vi } from 'vitest';

const getFullPixelatedConfig = vi.hoisted(() => vi.fn());
const safeJSON = vi.hoisted(() => vi.fn());
const smartFetch = vi.hoisted(() => vi.fn());

vi.mock('../components/config/config', () => ({ getFullPixelatedConfig }));
vi.mock('../components/foundation/well-known', () => ({ safeJSON }));
vi.mock('../components/foundation/smartfetch', () => ({ smartFetch }));

import { getHealthCheck } from '../components/foundation/healthcheck.server';

describe('getHealthCheck', () => {
	beforeEach(() => {
		getFullPixelatedConfig.mockReturnValue({
			siteInfo: { url: 'https://example.com' },
			routes: [{ path: '/' }],
		});
		safeJSON.mockResolvedValue({
			name: 'example-site',
			version: '1.2.3',
			deployMarker: '2026-12-11T16:00:00.000Z',
		});
		smartFetch.mockImplementation(async (url: string) => new Response(null, {
			status: 200,
			headers: {
				'Content-Type': url.endsWith('/sitemap.xml') ? 'application/xml' : 'text/html; charset=utf-8',
			},
		}));
	});

	it('returns successful root, sitemap, configuration, and release checks', async () => {
		const response = await getHealthCheck();
		const body = await response.json();

		expect(response.status).toBe(200);
		expect(body).toEqual({
			status: 'ok',
			package: 'example-site',
			version: '1.2.3',
			componentsVersion: expect.any(String),
			release: '2026-12-11T16:00:00.000Z',
			checks: {
				root: { status: 'ok', statusCode: 200, contentType: 'text/html; charset=utf-8' },
				sitemap: { status: 'ok', statusCode: 200, contentType: 'application/xml' },
				configuration: 'ok',
			},
		});
		expect(smartFetch).toHaveBeenCalledTimes(2);
		expect(smartFetch).toHaveBeenCalledWith('https://example.com', expect.objectContaining({
			responseType: 'status',
			retries: 0,
			requestInit: { method: 'HEAD' },
		}));
	});

	it('returns service unavailable when configuration is invalid', async () => {
		getFullPixelatedConfig.mockReturnValue({});

		const response = await getHealthCheck();
		const body = await response.json();

		expect(response.status).toBe(503);
		expect(body.status).toBe('fail');
		expect(body.checks.configuration).toBe('fail');
		expect(smartFetch).not.toHaveBeenCalled();
	});

	it('returns service unavailable when the sitemap check fails', async () => {
		smartFetch.mockImplementation(async (url: string) => {
			if (url.endsWith('/sitemap.xml')) throw new Error('sitemap unavailable');
			return new Response(null, {
				status: 200,
				headers: { 'Content-Type': 'text/html; charset=utf-8' },
			});
		});

		const response = await getHealthCheck();
		const body = await response.json();

		expect(response.status).toBe(503);
		expect(body.status).toBe('fail');
		expect(body.checks.root.status).toBe('ok');
		expect(body.checks.sitemap.status).toBe('fail');
	});
});
