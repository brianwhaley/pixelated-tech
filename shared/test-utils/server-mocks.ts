import React from 'react';
import rawConfig from '../../packages/pixelated-components/src/config/pixelated.config.json';
import type { PixelatedConfig } from '@pixelated-tech/components';

const sensitiveKeyPattern = /(access.?token|api.?key|client.?secret|password|private.?key|secret|token)/i;

function sanitizeConfigValue(value: unknown, key = ''): unknown {
	if (sensitiveKeyPattern.test(key)) return `test-${key}`;
	if (Array.isArray(value)) return value.map((item) => sanitizeConfigValue(item));
	if (value && typeof value === 'object') {
		return Object.fromEntries(Object.entries(value).map(([entryKey, entryValue]) => [entryKey, sanitizeConfigValue(entryValue, entryKey)]));
	}
	return value;
}

const testPixelatedConfig = sanitizeConfigValue(rawConfig) as PixelatedConfig;

export function createServerMocks() {
	return {
		__esModule: true,
		createWellKnownResponse: vi.fn((type: string, req: any) => ({ type, url: req.url })),
		generateMetaTags: vi.fn(() => React.createElement('meta', { 'data-testid': 'meta-tags' }, null)),
		PageMetaTags: () => React.createElement('meta', { 'data-testid': 'page-meta-tags' }, null),
		FooterMenu: () => React.createElement('div', { 'data-testid': 'footer-menu' }, null),
		WebsiteSchema: () => null,
		LocalBusinessSchema: () => null,
		ServicesSchema: () => null,
		BreadcrumbListSchema: () => null,
		VisualDesignStyles: () => null,
		StyleGuideUI: () => React.createElement('div', { id: 'colors-section' }, 'Style Guide UI'),
		PixelatedServerConfigProvider: ({ children }: any) => React.createElement('div', { 'data-testid': 'server-config-provider' }, children),
		getFullPixelatedConfig: vi.fn(() => structuredClone(testPixelatedConfig)),
		getHealthCheck: vi.fn(async () => new Response(JSON.stringify({
			status: 'ok',
			release: '2026-12-11T12:13:59.873-05:00',
			checks: {
				root: { status: 'ok', statusCode: 200, contentType: 'text/html; charset=utf-8' },
				sitemap: { status: 'ok', statusCode: 200, contentType: 'application/xml' },
				configuration: 'ok',
			},
		}), {
			status: 200,
			headers: {
				'Cache-Control': 'private, no-store',
				'Content-Type': 'application/json; charset=utf-8',
				'Pragma': 'no-cache',
				'Expires': '0',
			},
		})),
		buildSitemapConfig: () => ({ sitemap: true }),
		generateSitemap: async () => [{ url: 'https://example.com/sitemap.xml' }],
		generateSitemapJson: async () => ({ urlset: [{ loc: 'https://example.com/sitemap.xml' }] }),
		generateSiteMapRss: async () => '<?xml version="1.0" encoding="UTF-8"?>\n<?xml-stylesheet type="text/xsl" href="/rss.xsl"?>\n<rss version="2.0"><channel><title>Latest Updates</title><link>https://example.com</link><description>Latest site updates</description><item><title>https://example.com/sitemap.xml</title><link>https://example.com/sitemap.xml</link><guid isPermaLink="true">https://example.com/sitemap.xml</guid></item></channel></rss>',
		getOriginFromNextHeaders: async () => 'https://example.com',
		Manifest: vi.fn((opts: any) => ({ manifest: true, ...opts })),
		getEbayItem: vi.fn(async () => ({ legacyItemId: '123456789012', title: 'Test Sunglasses', description: 'Test description' })),
		getEbayProductSchema: vi.fn(() => ({ '@type': 'Product', name: 'Test Sunglasses' })),
	};
}
