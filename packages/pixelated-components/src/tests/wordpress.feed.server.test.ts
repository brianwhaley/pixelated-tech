import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../components/foundation/smartfetch', () => ({
	smartFetch: vi.fn(),
}));

const { smartFetch } = await import('../components/foundation/smartfetch');
const { getWordPressFeedPosts } = await import('../components/integrations/wordpress.server');
const mockSmartFetch = vi.mocked(smartFetch);

describe('WordPress Feed Server Functions', () => {
	beforeEach(() => {
		vi.resetAllMocks();
	});

	it('returns unique post titles and URLs and reuses the one-week cache', async () => {
		mockSmartFetch.mockResolvedValueOnce([
			{ title: { rendered: 'First &amp; Best' }, link: 'https://pixelated.test/first/' },
			{ title: { rendered: 'Duplicate' }, link: 'https://pixelated.test/first/' },
			{ title: { rendered: 'Second' }, link: 'https://pixelated.test/second/' },
		]);

		const firstResult = await getWordPressFeedPosts('https://pixelated.test/feed/');
		const secondResult = await getWordPressFeedPosts('https://pixelated.test/feed/');

		expect(firstResult).toEqual([
			{ title: 'First & Best', url: 'https://pixelated.test/first/' },
			{ title: 'Second', url: 'https://pixelated.test/second/' },
		]);
		expect(secondResult).toEqual(firstResult);
		expect(mockSmartFetch).toHaveBeenCalledOnce();
		expect(mockSmartFetch).toHaveBeenCalledWith('https://pixelated.test/wp-json/wp/v2/posts?per_page=100&_fields=title%2Clink', expect.objectContaining({
			responseType: 'json',
			nextCache: { revalidate: 60 * 60 * 24 * 7 },
		}));
	});

	it('limits the returned catalog', async () => {
		mockSmartFetch.mockResolvedValueOnce([
			{ title: { rendered: 'First' }, link: 'https://pixelated.test/first/' },
			{ title: { rendered: 'Second' }, link: 'https://pixelated.test/second/' },
		]);

		await expect(getWordPressFeedPosts('https://pixelated.test/atom/', 1)).resolves.toEqual([
			{ title: 'First', url: 'https://pixelated.test/first/' },
		]);
	});

	it('fetches full recent post bodies separately from the link catalog', async () => {
		mockSmartFetch.mockResolvedValueOnce([
			{
				title: { rendered: 'Recent post' },
				link: 'https://pixelated.test/recent/',
				content: { rendered: '<p>Complete article body.</p>' },
			},
		]);

		await expect(getWordPressFeedPosts('https://pixelated.test/feed/', 3, { includeContent: true })).resolves.toEqual([
			{
				title: 'Recent post',
				url: 'https://pixelated.test/recent/',
				content: '<p>Complete article body.</p>',
			},
		]);
		expect(mockSmartFetch).toHaveBeenCalledWith(
			'https://pixelated.test/wp-json/wp/v2/posts?per_page=3&_fields=title%2Clink%2Ccontent',
			expect.anything(),
		);
	});
});