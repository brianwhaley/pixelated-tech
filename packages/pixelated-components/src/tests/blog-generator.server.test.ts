import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pixelatedConfigFail } from '../test/test-data';

vi.mock('fs/promises', async (importOriginal) => {
	const actual = await importOriginal<typeof import('fs/promises')>();
	const mockedReadFile = vi.fn();
	const mockedMkdir = vi.fn();
	const mockedWriteFile = vi.fn();
	return {
		...actual,
		mkdir: mockedMkdir,
		readFile: mockedReadFile,
		writeFile: mockedWriteFile,
	};
});
vi.mock('../components/config/config', () => ({ getFullPixelatedConfig: vi.fn() }));
vi.mock('../components/foundation/smartfetch', () => ({ smartFetch: vi.fn() }));
vi.mock('../components/admin/sites/sites.integration', () => ({ getSiteConfig: vi.fn() }));
vi.mock('../components/integrations/wordpress.functions', () => ({
	createWordPressDraft: vi.fn(),
	updateWordPressDraft: vi.fn(),
	uploadWordPressMedia: vi.fn(),
}));
vi.mock('../components/integrations/wordpress.server', () => ({ getWordPressFeedPosts: vi.fn() }));
vi.mock('../components/integrations/magnific.server', () => ({
	findMagnificStockImage: vi.fn(),
	prepareMagnificStockImage: vi.fn(),
}));
vi.mock('../components/integrations/gemini.search.server', () => ({
	googleSearchWithGeminiGrounding: vi.fn(),
}));

const { getFullPixelatedConfig } = await import('../components/config/config');
const { readFile } = await import('fs/promises');
const { mkdir, writeFile } = await import('fs/promises');
const { smartFetch } = await import('../components/foundation/smartfetch');
const { getSiteConfig } = await import('../components/admin/sites/sites.integration');
const { createWordPressDraft } = await import('../components/integrations/wordpress.functions');
const { getWordPressFeedPosts } = await import('../components/integrations/wordpress.server');
const { googleSearchWithGeminiGrounding } = await import('../components/integrations/gemini.search.server');
const mockGetFullPixelatedConfig = vi.mocked(getFullPixelatedConfig);
const mockReadFile = vi.mocked(readFile);
const mockMkdir = vi.mocked(mkdir);
const mockWriteFile = vi.mocked(writeFile);
const mockSmartFetch = vi.mocked(smartFetch);
const mockGetSiteConfig = vi.mocked(getSiteConfig);
const mockCreateWordPressDraft = vi.mocked(createWordPressDraft);
const { updateWordPressDraft } = await import('../components/integrations/wordpress.functions');
const mockUpdateWordPressDraft = vi.mocked(updateWordPressDraft);
const { findMagnificStockImage } = await import('../components/integrations/magnific.server');
const mockFindMagnificStockImage = vi.mocked(findMagnificStockImage);
const mockGetWordPressFeedPosts = vi.mocked(getWordPressFeedPosts);
const mockGoogleSearchWithGeminiGrounding = vi.mocked(googleSearchWithGeminiGrounding);

const calendar = {
	blogCalendarConfig: {
		criteria: {
			objectiveCriteria: {
				require_minimum_words: 2,
				require_maximum_words: 4,
				require_minimum_blog_links: 1,
				require_minimum_site_links: 1,
				require_minimum_external_links: 1,
				required_call_to_action_link: 'https://example.com/contact',
				required_call_to_action_heading: 'Contact us today',
			},
		},
	},
	blogCalendar: [
		{ id: 1, targetPublishDate: '', title: 'First topic', notes: ['First note'], status: '' },
		{ id: 2, targetPublishDate: '', title: 'Second topic', notes: ['Second note'], status: '' },
	],
};

const geminiResponse = (text: string, totalTokenCount = 1) => ({
	usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount },
	candidates: [{ content: { parts: [{ text }] } }],
});

function requestPrompts(): string[] {
	return mockSmartFetch.mock.calls
		.filter((call) => call[1]?.requestInit?.body)
		.map((call) => JSON.parse(String(call[1]?.requestInit?.body)).contents[0].parts[0].text);
}

describe('generateBlogPostsFromCalendar', () => {
	beforeEach(() => {
		vi.resetAllMocks();
		mockGetSiteConfig.mockResolvedValue({ name: 'test-site', blog_url: 'https://blog.example.com' });
		mockReadFile.mockResolvedValue('');
		mockGetWordPressFeedPosts.mockResolvedValue([]);
		mockGoogleSearchWithGeminiGrounding.mockResolvedValue([]);
		mockGetFullPixelatedConfig.mockReturnValue({
			integrations: {
				googleGemini: pixelatedConfigFail.integrations!.googleGemini,
				wordpress: pixelatedConfigFail.integrations!.wordpress,
			},
		});
		mockSmartFetch.mockResolvedValue(geminiResponse('final article'));
		mockCreateWordPressDraft.mockResolvedValue({ ID: 101, status: 'draft' });
		mockUpdateWordPressDraft.mockResolvedValue({ ID: 101, status: 'draft' });
		mockFindMagnificStockImage.mockResolvedValue(null);
	});

	it('passes each complete pass output into the next pilot pass and accepts the final article', async () => {
		mockSmartFetch
			.mockResolvedValueOnce(geminiResponse('draft article'))
			.mockResolvedValueOnce(geminiResponse('enriched article'))
			.mockResolvedValueOnce(geminiResponse('linked article'))
			.mockResolvedValueOnce(geminiResponse('original article is too long'))
			.mockResolvedValueOnce(geminiResponse('final article'))
			.mockResolvedValueOnce(geminiResponse(JSON.stringify({
				imageBrief: 'A welder working on a custom steel railing in a bright workshop',
				imageSearchTerms: ['custom steel railing', 'welder workshop', 'metal fabrication'],
				imageAltText: 'Welder fabricating a custom steel railing in a workshop',
			})));

		const result = await (await import('../components/admin/blog/blog-generator.server')).generateBlogPostsFromCalendar(calendar, new FormData());
		const prompts = requestPrompts();

		expect(result.results[0]).toMatchObject({ calendarId: 1, status: 'draft', postId: 101 });
		expect(prompts).toHaveLength(6);
		expect(prompts[1]).toContain('draft article');
		expect(prompts[2]).toContain('enriched article');
		expect(prompts[3]).toContain('linked article');
		expect(prompts[4]).toContain('original article');
		expect(prompts[5]).toContain('imageSearchTerms');
		expect(prompts[5]).toContain('final article');
		expect(mockCreateWordPressDraft).toHaveBeenCalledWith(expect.objectContaining({ content: 'final article' }));
		expect(result.results[0].assessment).toEqual(expect.objectContaining({
			metrics: expect.objectContaining({ wordCount: 2 }),
		}));
		expect(result.calendar.blogCalendar[0]).toMatchObject({
			imageBrief: 'A welder working on a custom steel railing in a bright workshop',
			imageSearchTerms: ['custom steel railing', 'welder workshop', 'metal fabrication'],
		});
	});

	it('uses complete rolling repetition context from live and newly generated posts', async () => {
		mockGetSiteConfig.mockResolvedValue({
			name: 'threemuses',
			blog_url: 'https://www.thethreemusesofbluffton.com',
			blogRss: 'https://www.thethreemusesofbluffton.com/feed/',
		});
		const livePosts = [
			{ title: 'Live one', url: 'https://example.com/one', content: 'Complete live body one' },
			{ title: 'Live two', url: 'https://example.com/two', content: 'Complete live body two' },
			{ title: 'Live three', url: 'https://example.com/three', content: 'Complete live body three' },
		];
		mockGetWordPressFeedPosts.mockResolvedValueOnce(livePosts).mockResolvedValueOnce(livePosts);
		mockSmartFetch.mockImplementation(async (url, options) => {
			const pass = mockSmartFetch.mock.calls.length;
			return geminiResponse(pass > 5 ? 'new article two' : 'new article one');
		});

		const formData = new FormData();
		formData.set('siteName', 'threemuses');
		formData.set('count', '2');
		await (await import('../components/admin/blog/blog-generator.server')).generateBlogPostsFromCalendar(calendar, formData);
		const prompts = requestPrompts();
		const secondArticlePrompt = prompts[8];

		expect(mockGetWordPressFeedPosts).toHaveBeenCalledTimes(2);
		expect(prompts[3]).toContain('Complete live body one');
		expect(secondArticlePrompt).toContain('Complete live body two');
		expect(secondArticlePrompt).toContain('Complete live body three');
		expect(secondArticlePrompt).toContain('new article one');
		expect(secondArticlePrompt).not.toContain('Complete live body one');
	});

	it('uses one conditional length pass for out-of-range articles without blocking acceptance', async () => {
		mockSmartFetch.mockResolvedValueOnce(geminiResponse('draft'))
			.mockResolvedValueOnce(geminiResponse('enriched'))
			.mockResolvedValueOnce(geminiResponse('linked'))
			.mockResolvedValueOnce(geminiResponse('original'))
			.mockResolvedValueOnce(geminiResponse('still too short'));

		const result = await (await import('../components/admin/blog/blog-generator.server')).generateBlogPostsFromCalendar(calendar, new FormData());
		const prompts = requestPrompts();

		expect(prompts[4]).toContain('Increase the blog post');
		expect(result.results[0].status).toBe('draft');
		expect(result.usage.requestCount).toBe(6);
		expect(result.calendar.blogCalendar[0]).toMatchObject({ status: 'draft', postId: 101 });
	});

	it('uses the deletion wording when the article exceeds the configured maximum', async () => {
		const longArticle = Array.from({ length: 10 }, (_, index) => `word${index}`).join(' ');
		mockSmartFetch.mockResolvedValueOnce(geminiResponse(longArticle))
			.mockResolvedValueOnce(geminiResponse(longArticle))
			.mockResolvedValueOnce(geminiResponse(longArticle))
			.mockResolvedValueOnce(geminiResponse(longArticle))
			.mockResolvedValueOnce(geminiResponse('shortened article'));

		await (await import('../components/admin/blog/blog-generator.server')).generateBlogPostsFromCalendar(calendar, new FormData());

		expect(requestPrompts()[4]).toContain('Reduce the blog post');
	});

	it('reports informational assessment metrics without using self-assessment or a failure gate', async () => {
		mockSmartFetch.mockResolvedValueOnce(geminiResponse('one two three four five'))
			.mockResolvedValueOnce(geminiResponse('one two three four five'))
			.mockResolvedValueOnce(geminiResponse('one two three four five'))
			.mockResolvedValueOnce(geminiResponse('one two three four five'))
			.mockResolvedValueOnce(geminiResponse('one two three four five'));

		const result = await (await import('../components/admin/blog/blog-generator.server')).generateBlogPostsFromCalendar(calendar, new FormData());

		expect(result.results[0].status).toBe('draft');
		expect(mockCreateWordPressDraft).toHaveBeenCalledOnce();
	});

	it('updates metadata from existing WordPress content without running article generation', async () => {
		mockSmartFetch
			.mockResolvedValueOnce({
				posts: [{ ID: 101, title: 'Existing topic', content: '<p>Existing WordPress article body</p>' }],
			})
			.mockResolvedValueOnce(geminiResponse(JSON.stringify({
				imageBrief: 'A realistic stock photograph for the existing article',
				imageSearchTerms: ['first image term', 'second image term', 'third image term'],
				imageAltText: 'A descriptive alternative text for the image',
			})));
		const updateCalendar = {
			blogCalendar: [{
				id: 1,
				targetPublishDate: '',
				title: 'Existing topic',
				notes: [],
				status: 'draft',
				postId: 101,
			}],
		};
		const formData = new FormData();
		formData.set('operation', 'update');
		formData.set('draftIds', '101');
		formData.set('updateMode', 'metadata');

		const result = await (await import('../components/admin/blog/blog-generator.server')).generateBlogPostsFromCalendar(updateCalendar, formData);

		expect(requestPrompts()).toHaveLength(1);
		expect(requestPrompts()[0]).toContain('Existing WordPress article body');
		expect(result.calendar.blogCalendar[0]).toMatchObject({
			imageBrief: 'A realistic stock photograph for the existing article',
			imageSearchTerms: ['first image term', 'second image term', 'third image term'],
			imageAltText: 'A descriptive alternative text for the image',
		});
		expect(mockCreateWordPressDraft).not.toHaveBeenCalled();
		expect(mockUpdateWordPressDraft).not.toHaveBeenCalled();
	});

	it('updates an image without running Gemini or regenerating metadata', async () => {
		mockSmartFetch.mockResolvedValueOnce({
			posts: [{ ID: 101, title: 'Existing topic' }],
		});
		const updateCalendar = {
			blogCalendar: [{
				id: 1,
				targetPublishDate: '',
				title: 'Existing topic',
				notes: [],
				status: 'draft',
				postId: 101,
				imageBrief: 'Existing image brief',
				imageSearchTerms: ['existing term one', 'existing term two', 'existing term three'],
				imageAltText: 'Existing image alt text',
			}],
		};
		const formData = new FormData();
		formData.set('operation', 'update');
		formData.set('draftIds', '101');
		formData.set('updateMode', 'image');

		const result = await (await import('../components/admin/blog/blog-generator.server')).generateBlogPostsFromCalendar(updateCalendar, formData);

		expect(requestPrompts()).toHaveLength(0);
		expect(mockFindMagnificStockImage).not.toHaveBeenCalled();
		expect(mockUpdateWordPressDraft).toHaveBeenCalledOnce();
		expect(result.results[0]).toMatchObject({ status: 'draft', postId: 101 });
	});

	it('regenerates local content into the existing Markdown filename', async () => {
		mockGetSiteConfig.mockResolvedValue({
			name: 'palmetto2step',
			localPath: '/site',
			blog_publish_target: 'local',
		});
		mockGetFullPixelatedConfig.mockReturnValue({
			integrations: {
				googleGemini: pixelatedConfigFail.integrations!.googleGemini,
				wordpress: pixelatedConfigFail.integrations!.wordpress,
			},
		});
		mockSmartFetch
			.mockResolvedValueOnce(geminiResponse('draft article'))
			.mockResolvedValueOnce(geminiResponse('enriched article'))
			.mockResolvedValueOnce(geminiResponse('linked article'))
			.mockResolvedValueOnce(geminiResponse('original article'))
			.mockResolvedValueOnce(geminiResponse('replacement article'));

		const updateCalendar = {
			blogCalendar: [{
				id: 5,
				targetPublishDate: '',
				title: 'Existing Local Topic',
				notes: [],
				status: 'draft',
				postId: 'existing-local-topic.md',
			}],
		};
		const formData = new FormData();
		formData.set('siteName', 'palmetto2step');
		formData.set('operation', 'update');
		formData.set('draftIds', 'existing-local-topic.md');
		formData.set('updateMode', 'content');

		await (await import('../components/admin/blog/blog-generator.server')).generateBlogPostsFromCalendar(updateCalendar, formData);

		expect(mockWriteFile).toHaveBeenCalledWith(
			'/site/public/data/blogposts/existing-local-topic.md',
			'# Existing Local Topic\n\nreplacement article',
			'utf8',
		);
	});

	it('reads an existing local Markdown post for metadata updates without rewriting content', async () => {
		mockGetSiteConfig.mockResolvedValue({
			name: 'palmetto2step',
			localPath: '/site',
			blog_publish_target: 'local',
		});
		mockGetFullPixelatedConfig.mockReturnValue({
			integrations: {
				googleGemini: pixelatedConfigFail.integrations!.googleGemini,
				wordpress: pixelatedConfigFail.integrations!.wordpress,
			},
		});
		mockReadFile.mockResolvedValue('# Existing Local Topic\n\nExisting local article body');
		mockSmartFetch.mockResolvedValueOnce(geminiResponse(JSON.stringify({
			imageBrief: 'A realistic stock photograph for the local article',
			imageSearchTerms: ['local image one', 'local image two', 'local image three'],
			imageAltText: 'A descriptive local image',
		})));

		const updateCalendar = {
			blogCalendar: [{
				id: 5,
				targetPublishDate: '',
				title: 'Existing Local Topic',
				notes: [],
				status: 'draft',
				postId: 'existing-local-topic.md',
			}],
		};
		const formData = new FormData();
		formData.set('siteName', 'palmetto2step');
		formData.set('operation', 'update');
		formData.set('draftIds', 'existing-local-topic.md');
		formData.set('updateMode', 'metadata');

		const result = await (await import('../components/admin/blog/blog-generator.server')).generateBlogPostsFromCalendar(updateCalendar, formData);

		expect(mockReadFile).toHaveBeenCalledWith('/site/public/data/blogposts/existing-local-topic.md', 'utf8');
		expect(mockWriteFile).not.toHaveBeenCalled();
		expect(requestPrompts()).toHaveLength(1);
		expect(requestPrompts()[0]).toContain('Existing local article body');
		expect(result.calendar.blogCalendar[0]).toMatchObject({
			imageBrief: 'A realistic stock photograph for the local article',
			imageSearchTerms: ['local image one', 'local image two', 'local image three'],
		});
	});

	it('writes local Markdown posts and keeps Magnific metadata without WordPress calls', async () => {
		mockGetSiteConfig.mockResolvedValue({
			name: 'palmetto2step',
			localPath: '/site',
			blog_publish_target: 'local',
			url: 'https://local.example.com',
			blogRss: 'https://local.example.com/rss.xml',
		});
		mockGetFullPixelatedConfig.mockReturnValue({
			integrations: {
				googleGemini: pixelatedConfigFail.integrations!.googleGemini,
				magnific: pixelatedConfigFail.integrations!.magnific,
				wordpress: pixelatedConfigFail.integrations!.wordpress,
			},
		});
		mockSmartFetch
			.mockResolvedValueOnce('<rss><channel><item><title>Recent local post</title><link>https://local.example.com/blog/recent-local-post</link><description>Recent local article body</description></item></channel></rss>')
			.mockResolvedValueOnce('<rss><channel><item><title>Recent local post</title><link>https://local.example.com/blog/recent-local-post</link><description>Recent local article body</description></item></channel></rss>')
			.mockResolvedValueOnce('<urlset><url><loc>https://local.example.com/services/painting</loc></url><url><loc>https://local.example.com/blog/recent-local-post</loc></url></urlset>')
			.mockResolvedValueOnce(geminiResponse('draft article'))
			.mockResolvedValueOnce(geminiResponse('enriched article'))
			.mockResolvedValueOnce(geminiResponse('linked article'))
			.mockResolvedValueOnce(geminiResponse('original article'))
			.mockResolvedValueOnce(geminiResponse('final article'))
			.mockResolvedValueOnce(geminiResponse(JSON.stringify({
				imageBrief: 'A realistic stock photograph of a painter preparing a home exterior',
				imageSearchTerms: ['house painter', 'exterior painting', 'home improvement'],
				imageAltText: 'Painter preparing a home exterior for a new finish',
			})));
		mockFindMagnificStockImage.mockResolvedValue({
			id: 'image-1',
			title: 'Painter preparing a home exterior',
			detailUrl: 'https://magnific.example/image-1',
			licenseUrl: 'https://magnific.example/license-1',
			provider: 'stock',
			orientation: 'horizontal',
			sourceUrl: 'https://magnific.example/source-1',
		});

		const localCalendar = {
			blogCalendar: [{
				id: 5,
				targetPublishDate: 'December 29',
				title: 'Local Painting Topic',
				notes: [],
				status: '',
			}],
		};
		const formData = new FormData();
		formData.set('siteName', 'palmetto2step');
		const result = await (await import('../components/admin/blog/blog-generator.server')).generateBlogPostsFromCalendar(localCalendar, formData);

		expect(mockMkdir).toHaveBeenCalledWith('/site/public/data/blogposts', { recursive: true });
		expect(mockWriteFile).toHaveBeenCalledWith(
			'/site/public/data/blogposts/2026-12-29_local_painting_topic.md',
			'# Local Painting Topic\n\nfinal article',
			'utf8',
		);
		expect(mockGetWordPressFeedPosts).not.toHaveBeenCalled();
		expect(mockReadFile).not.toHaveBeenCalled();
		expect(requestPrompts().some((prompt) => prompt.includes('Recent local post'))).toBe(true);
		expect(requestPrompts().some((prompt) => prompt.includes('https://local.example.com/services/painting'))).toBe(true);
		expect(requestPrompts().every((prompt) => !prompt.includes('https://local.example.com/blog/recent-local-post') || prompt.includes('Recent local post'))).toBe(true);
		expect(mockFindMagnificStockImage).toHaveBeenCalledOnce();
		expect(mockCreateWordPressDraft).not.toHaveBeenCalled();
		expect(mockUpdateWordPressDraft).not.toHaveBeenCalled();
		expect(result.results[0]).toMatchObject({
			status: 'draft',
			postId: '2026-12-29_local_painting_topic.md',
			imageStatus: 'selected',
		});
		expect(result.calendar.blogCalendar[0]).toMatchObject({
			postId: '2026-12-29_local_painting_topic.md',
			magnificImage: { id: 'image-1' },
		});
	});
});
