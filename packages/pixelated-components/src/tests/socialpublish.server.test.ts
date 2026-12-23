import { beforeEach, describe, expect, it, vi } from 'vitest';

const getFullPixelatedConfig = vi.hoisted(() => vi.fn());
const publishToNextdoor = vi.hoisted(() => vi.fn());
const closePuppeteerBrowser = vi.hoisted(() => vi.fn());
const launchPuppeteerBrowser = vi.hoisted(() => vi.fn());
const openPuppeteerPage = vi.hoisted(() => vi.fn());
const getWordPressPost = vi.hoisted(() => vi.fn());

vi.mock('../components/config/config', () => ({ getFullPixelatedConfig }));
vi.mock('../components/integrations/nextdoor.server', () => ({ publishToNextdoor }));
vi.mock('../components/integrations/puppeteer.server', () => ({
	closePuppeteerBrowser,
	launchPuppeteerBrowser,
	openPuppeteerPage,
}));
vi.mock('../components/integrations/wordpress.server', () => ({ getWordPressPost }));

import { publishSocialPost } from '../components/admin/socialpublish/socialpublish.server';
import { pixelatedConfig } from '../test/test-data';

const executablePath = '/browser/chrome';
const socialSite = 'example';

const config = {
	integrations: {
		wordpress: pixelatedConfig.integrations?.wordpress,
		socialPublish: {
		nextdoor: { sites: { example: { username: 'nextdoor-user', password: 'nextdoor-password', businessPageUrl: 'https://nextdoor.com/page/example' } } },
		},
		puppeteer: { executable_path: executablePath },
		smtp: { smtpUser: 'smtp@example.com' },
	},
};

const post = {
	ID: '42',
	title: 'Published title',
	excerpt: 'Published excerpt',
	URL: 'https://blog.example.com/published-title',
};

describe('publishSocialPost', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		getFullPixelatedConfig.mockReturnValue(config);
		getWordPressPost.mockResolvedValue(post);
		launchPuppeteerBrowser.mockResolvedValue({ id: 'browser' });
		openPuppeteerPage.mockResolvedValue({ id: 'page' });
		closePuppeteerBrowser.mockResolvedValue(undefined);
		publishToNextdoor.mockResolvedValue(undefined);
	});

	it('publishes the WordPress post to the configured Nextdoor site', async () => {
		await expect(publishSocialPost({ site: socialSite, postId: '42' })).resolves.toEqual({
			site: socialSite,
			postId: '42',
			url: post.URL,
			destinations: ['nextdoor'],
		});

		expect(getWordPressPost).toHaveBeenCalledWith({
			site: pixelatedConfig.integrations?.wordpress?.site,
			postId: '42',
			postUrl: undefined,
			baseURL: pixelatedConfig.integrations?.wordpress?.baseURL,
		});
		expect(launchPuppeteerBrowser).toHaveBeenCalledWith({ headless: true, executablePath, timeout: 120000 });
		expect(publishToNextdoor).toHaveBeenCalledWith({
			page: { id: 'page' },
			username: 'nextdoor-user',
			password: 'nextdoor-password',
			businessPageUrl: 'https://nextdoor.com/page/example',
			title: post.title,
			excerpt: post.excerpt,
			url: post.URL,
		});
		expect(closePuppeteerBrowser).toHaveBeenCalledWith({ id: 'browser' });
	});

	it('uses the requested destinations and post URL', async () => {
		await publishSocialPost({ site: socialSite, postUrl: post.URL, destinations: ['nextdoor'] });

		expect(getWordPressPost).toHaveBeenCalledWith(expect.objectContaining({ postId: undefined, postUrl: post.URL }));
	});

	it('loads an authenticated Nextdoor session without requiring credentials', async () => {
		getFullPixelatedConfig.mockReturnValue({
			...config,
			integrations: {
				...config.integrations,
				socialPublish: { nextdoor: { sites: { example: { businessPageUrl: 'https://nextdoor.com/page/example' } } } },
			},
		});
		const cookies = [{ name: 'session', value: 'cookie', domain: '.nextdoor.com', path: '/' }];
		const page = { id: 'page', setCookie: vi.fn() };
		openPuppeteerPage.mockResolvedValue(page);

		await expect(publishSocialPost({ site: socialSite, postId: '42', nextdoorSession: { cookies } })).resolves.toBeDefined();
		expect(page.setCookie).toHaveBeenCalledWith(...cookies);
		expect(publishToNextdoor).toHaveBeenCalledWith(expect.objectContaining({ authenticated: true }));
	});

	it('adds the Nextdoor domain to session cookies missing cookie scope', async () => {
		getFullPixelatedConfig.mockReturnValue({
			...config,
			integrations: {
				...config.integrations,
				socialPublish: { nextdoor: { sites: { example: { businessPageUrl: 'https://nextdoor.com/page/example' } } } },
			},
		});
		const cookie = { name: 'session', value: 'cookie', path: '/' };
		const page = { id: 'page', setCookie: vi.fn() };
		openPuppeteerPage.mockResolvedValue(page);

		await expect(publishSocialPost({ site: socialSite, postId: '42', nextdoorSession: { cookies: [cookie] } })).resolves.toBeDefined();
		expect(page.setCookie).toHaveBeenCalledWith({ ...cookie, domain: '.nextdoor.com' });
	});

	it('rejects missing WordPress configuration before fetching the post', async () => {
		getFullPixelatedConfig.mockReturnValue({ integrations: {} });

		await expect(publishSocialPost({ site: socialSite, postId: '42' })).rejects.toThrow('WordPress site is not configured.');
		expect(getWordPressPost).not.toHaveBeenCalled();
	});

	it('rejects when WordPress returns no post', async () => {
		getWordPressPost.mockResolvedValue(null);

		await expect(publishSocialPost({ site: socialSite, postId: '42' })).rejects.toThrow('WordPress post could not be found.');
	});

	it('rejects unsupported destinations', async () => {
		await expect(publishSocialPost({ site: socialSite, postId: '42', destinations: ['facebook' as never] })).rejects.toThrow(
			'Unsupported social destination: facebook'
		);

	});

	it('rejects missing Nextdoor credentials', async () => {
		getFullPixelatedConfig.mockReturnValue({
			...config,
			integrations: {
				...config.integrations,
				socialPublish: { nextdoor: { sites: { example: { businessPageUrl: 'https://nextdoor.com/page/example' } } } },
				smtp: {},
			},
		});

		await expect(publishSocialPost({ site: socialSite, postId: '42' })).rejects.toThrow(
			'Nextdoor credentials are not configured for site: example'
		);
	});

	it('cleans up when the Nextdoor publisher fails', async () => {
		const error = new Error('Nextdoor rejected the post');
		publishToNextdoor.mockRejectedValue(error);

		await expect(publishSocialPost({ site: socialSite, postId: '42' })).rejects.toBe(error);
		expect(closePuppeteerBrowser).toHaveBeenCalledWith({ id: 'browser' });
	});
});
