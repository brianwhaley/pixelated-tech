import { getFullPixelatedConfig } from '../config/config';
import { safeJSON } from './well-known';
import { smartFetch } from './smartfetch';
import { pixelatedComponentsVersion } from '../../version';

interface HealthCheckResult {
	status: 'ok' | 'fail';
	statusCode?: number;
	contentType?: string;
}

interface HealthCheckPayload {
	status: 'ok' | 'fail';
	package?: string;
	version?: string;
	componentsVersion: string;
	release?: string;
	checks: {
		root: HealthCheckResult;
		sitemap: HealthCheckResult;
		configuration: 'ok' | 'fail';
	};
}

const HEALTH_HEADERS = {
	// Cache policy is managed by customHttp.yml for deployed site responses.
	// 'Cache-Control': 'private, no-store, no-cache, max-age=0, s-maxage=0, must-revalidate',
	'Content-Type': 'application/json; charset=utf-8',
	// 'Pragma': 'no-cache',
	// 'Expires': '0',
};

async function checkEndpoint(url: string, expectedContentType: string): Promise<HealthCheckResult> {
	try {
		const response = await smartFetch(url, {
			responseType: 'status',
			retries: 0,
			timeout: 3000,
			requestInit: { method: 'HEAD' },
		}) as Response;
		const contentType = response.headers.get('Content-Type') ?? '';
		const result: HealthCheckResult = {
			status: response.ok && contentType.toLowerCase().startsWith(expectedContentType) ? 'ok' : 'fail',
			statusCode: response.status,
			contentType,
		};
		return result;
	} catch {
		return { status: 'fail' };
	}
}

function isValidConfiguration(config: ReturnType<typeof getFullPixelatedConfig>): boolean {
	return Boolean(
		config &&
		typeof config === 'object' &&
		config.siteInfo &&
		typeof config.siteInfo.url === 'string' &&
		config.siteInfo.url.length > 0 &&
		Array.isArray(config.routes),
	);
}

export async function getHealthCheck(): Promise<Response> {
	const config = getFullPixelatedConfig();
	const configurationStatus = isValidConfiguration(config) ? 'ok' : 'fail';
	const siteUrl = isValidConfiguration(config) ? config.siteInfo?.url?.replace(/\/+$/, '') ?? '' : '';
	const packageJson = await safeJSON(`${process.cwd()}/package.json`) as { name?: unknown; version?: unknown; deployMarker?: unknown } | null;
	const packageName = typeof packageJson?.name === 'string' ? packageJson.name : undefined;
	const packageVersion = typeof packageJson?.version === 'string' ? packageJson.version : undefined;
	const release = typeof packageJson?.deployMarker === 'string' ? packageJson.deployMarker : undefined;

	const [root, sitemap] = siteUrl
		? await Promise.all([
			checkEndpoint(siteUrl, 'text/html'),
			checkEndpoint(`${siteUrl}/sitemap.xml`, 'application/xml'),
		])
		: [
			{ status: 'fail' as const },
			{ status: 'fail' as const },
		];

	const payload: HealthCheckPayload = {
		status: configurationStatus === 'ok' && root.status === 'ok' && sitemap.status === 'ok' ? 'ok' : 'fail',
		...(packageName ? { package: packageName } : {}),
		...(packageVersion ? { version: packageVersion } : {}),
		componentsVersion: pixelatedComponentsVersion,
		...(release ? { release } : {}),
		checks: {
			root,
			sitemap,
			configuration: configurationStatus,
		},
	};

	return new Response(JSON.stringify(payload), {
		status: payload.status === 'ok' ? 200 : 503,
		headers: HEALTH_HEADERS,
	});
}
