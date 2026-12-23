"use server";

import { readFile } from 'fs/promises';
import path from 'path';
import { decode } from 'html-entities';
import { getFullPixelatedConfig } from '../../config/config';
import { smartFetch } from '../../foundation/smartfetch';
import { buildUrl } from '../../foundation/urlbuilder';
import { getSiteConfig } from '../sites/sites.integration';
import { type WordPressBlogLink, type WordPressBlogPostContext } from '../../integrations/wordpress.functions';
import { getWordPressFeedPosts } from '../../integrations/wordpress.server';
import { googleSearchWithGeminiGrounding, type GoogleSearchResult } from '../../integrations/gemini.search.server';
import { findMagnificStockImage, type MagnificStockImage } from '../../integrations/magnific.server';
import { getBlogDataPath, readLocalBlogPost, writeLocalBlogPost } from './blog-generator-local.server';
import { publishWordPressBlogPost } from './blog-generator-wordpress.server';

const debug = false;

/*
 * Historical note (2026-10-11T02:23:55Z): Post-generation validation of Gemini
 * blog drafts was removed. It was not proven to improve results, increased
 * complexity and maintenance burden by roughly 10x, and made the workflow
 * confusing. Recreating this functionality requires explicit approval from
 * Brian Whaley before implementation.
 */


type BlogCriteria = {
	objectiveCriteria?: {
		[key: string]: number | boolean | string | undefined;
		minimumWords?: number;
		maximumWords?: number;
		requireIntroParagraph?: boolean;
		requireConclusionParagraph?: boolean;
		requireCallToAction?: boolean;
		minimumBodyParagraphs?: number;
		minimumParagraphSentences?: number;
		minimumBlogLinks?: number;
		minimumSiteLinks?: number;
		minimumExternalLinks?: number;
		requiredCallToActionLink?: string;
		requireWordPressBlocks?: boolean;
		requiredCallToActionHeading?: string;
	};
};

function normalizeObjectiveCriteria(objective: BlogCriteria['objectiveCriteria'] = {}): NonNullable<BlogCriteria['objectiveCriteria']> {
	return {
		...objective,
		minimumWords: objective.minimumWords ?? objective.minimum_words as number | undefined
			?? objective.require_minimum_words as number | undefined,
		maximumWords: objective.maximumWords ?? objective.maximum_words as number | undefined
			?? objective.require_maximum_words as number | undefined,
		requireIntroParagraph: objective.requireIntroParagraph ?? objective.require_intro_paragraph as boolean | undefined,
		requireConclusionParagraph: objective.requireConclusionParagraph ?? objective.require_conclusion_paragraph as boolean | undefined,
		requireCallToAction: objective.requireCallToAction ?? objective.require_call_to_action as boolean | undefined,
		minimumBodyParagraphs: objective.minimumBodyParagraphs ?? objective.minimum_body_paragraphs as number | undefined
			?? objective.require_minimum_body_paragraphs as number | undefined,
		minimumParagraphSentences: objective.minimumParagraphSentences ?? objective.minimum_paragraph_sentences as number | undefined
			?? objective.require_minimum_paragraph_sentences as number | undefined,
		minimumBlogLinks: objective.minimumBlogLinks ?? objective.minimum_blog_links as number | undefined
			?? objective.require_minimum_blog_links as number | undefined,
		minimumSiteLinks: objective.minimumSiteLinks ?? objective.minimum_site_links as number | undefined
			?? objective.require_minimum_site_links as number | undefined,
		minimumExternalLinks: objective.minimumExternalLinks ?? objective.minimum_external_links as number | undefined
			?? objective.require_minimum_external_links as number | undefined,
		requiredCallToActionLink: objective.requiredCallToActionLink ?? objective.required_call_to_action_link as string | undefined,
		requireWordPressBlocks: objective.requireWordPressBlocks ?? objective.require_wordpress_blocks as boolean | undefined,
		requiredCallToActionHeading: objective.requiredCallToActionHeading ?? objective.required_call_to_action_heading as string | undefined,
	};
}

function normalizeBlogTitle(title: string): string {
	return title
		.replace(/<[^>]*>/g, '')
		.replace(/&#8220;|&#8221;|&ldquo;|&rdquo;/g, '"')
		.replace(/&#8216;|&#8217;|&lsquo;|&rsquo;/g, "'")
		.replace(/&quot;/g, '"')
		.replace(/&amp;/g, '&')
		.replace(/\s+/g, ' ')
		.trim()
		.toLowerCase();
}

type SiteLink = {
	title: string;
	url: string;
};

function extractXmlValue(xml: string, tagName: string): string {
	const match = xml.match(new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)</${tagName}>`, 'i'));
	if (!match) return '';
	return decode(match[1].replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, '$1').replace(/<[^>]*>/g, '').trim());
}

async function getRssFeedPosts(feedUrl: string, count = 100, options: { includeContent?: boolean } = {}): Promise<Array<WordPressBlogLink | WordPressBlogPostContext>> {
	const normalizedFeedUrl = feedUrl.trim();
	if (!normalizedFeedUrl || count <= 0) return [];
	try {
		const xml = await smartFetch(normalizedFeedUrl, { responseType: 'text', timeout: 30000 }) as string;
		const items = xml.match(/<item\b[^>]*>[\s\S]*?<\/item>/gi) || [];
		const seenUrls = new Set<string>();
		const posts: Array<WordPressBlogLink | WordPressBlogPostContext> = [];
		for (const item of items) {
			const title = extractXmlValue(item, 'title');
			const url = extractXmlValue(item, 'link');
			if (!title || !url || seenUrls.has(url)) continue;
			try {
				if (!['http:', 'https:'].includes(new URL(url).protocol)) continue;
			} catch {
				continue;
			}
			seenUrls.add(url);
			posts.push(options.includeContent
				? { title, url, content: extractXmlValue(item, 'description') }
				: { title, url });
			if (posts.length >= count) break;
		}
		return posts;
	} catch (error) {
		console.error('[blog-generator] Error fetching RSS feed links', error);
		return [];
	}
}

async function getSiteMapLinks(siteUrl: string): Promise<SiteLink[]> {
	try {
		const sitemapUrl = new URL('/sitemap.xml', siteUrl).toString();
		const xml = await smartFetch(sitemapUrl, { responseType: 'text', timeout: 30000 }) as string;
		const entries = xml.match(/<url\b[^>]*>[\s\S]*?<\/url>/gi) || [];
		const links: SiteLink[] = [];
		const seenUrls = new Set<string>();
		for (const entry of entries) {
			const url = extractXmlValue(entry, 'loc');
			if (!url || seenUrls.has(url)) continue;
			try {
				const parsedUrl = new URL(url);
				if (!['http:', 'https:'].includes(parsedUrl.protocol) || parsedUrl.pathname.toLowerCase().includes('blog')) continue;
				const title = parsedUrl.pathname === '/'
					? 'Home'
					: decodeURIComponent(parsedUrl.pathname.split('/').filter(Boolean).at(-1) || '')
						.replace(/[-_]+/g, ' ')
						.replace(/\b\w/g, (letter) => letter.toUpperCase());
				if (!title) continue;
				seenUrls.add(url);
				links.push({ title, url });
			} catch {
				continue;
			}
		}
		return links;
	} catch (error) {
		console.error('[blog-generator] Error fetching sitemap links', error);
		return [];
	}
}

async function getSiteLinks(site: { localPath?: string } | null): Promise<SiteLink[]> {
	if (!site?.localPath) return [];
	try {
		const configPath = path.join(site.localPath, 'src', 'app', 'config', 'pixelated.config.json');
		const config = JSON.parse(await readFile(configPath, 'utf8')) as { routes?: unknown; siteInfo?: { url?: unknown } };
		if (!Array.isArray(config.routes) || typeof config.siteInfo?.url !== 'string' || !config.siteInfo.url.trim()) return [];
		const siteUrl = new URL(config.siteInfo.url);
		return config.routes.flatMap((route): SiteLink[] => {
			if (!route || typeof route !== 'object') return [];
			const item = route as { name?: unknown; path?: unknown; routes?: unknown };
			if (item.routes || typeof item.name !== 'string' || typeof item.path !== 'string' || !item.path.trim()) return [];
			try {
				const routeUrl = new URL(item.path, siteUrl);
				const url = new URL(`${routeUrl.pathname}${routeUrl.search}${routeUrl.hash}`, siteUrl).toString();
				if (!['http:', 'https:'].includes(new URL(url).protocol)) return [];
				return [{ title: item.name, url }];
			} catch {
				return [];
			}
		});
	} catch (error) {
		console.error('[blog-generator] Unable to load site-link catalog', error);
		return [];
	}
}

export type BlogCalendarEntry = {
	id: number;
	targetPublishDate: string;
	title: string;
	notes: string[];
	status: string;
	postId?: string | number;
	imageStatus?: 'selected' | 'not-found';
	imageBrief?: string;
	imageSearchTerms?: string[];
	imageAltText?: string;
	magnificImage?: Omit<MagnificStockImage, 'sourceUrl'>;
	wordpressMediaId?: string | number;
};

export type BlogCalendarData = {
	blogCalendarConfig?: {
		criteria?: BlogCriteria;
		[key: string]: unknown;
	};
	blogCalendar: BlogCalendarEntry[];
};

export type GeminiUsage = {
	model: string;
	requestCount: number;
	promptTokenCount: number;
	candidatesTokenCount: number;
	totalTokenCount: number;
	thoughtsTokenCount: number;
	cachedContentTokenCount: number;
};

export type BlogGenerationResult = {
	calendar: BlogCalendarData;
	results: Array<{
		calendarId: number;
		title: string;
		status: 'draft' | 'failed';
		postId?: string | number;
		imageStatus?: 'selected' | 'not-found';
		assessment?: ArticleAssessment;
		error?: string;
	}>;
	usage: GeminiUsage;
};

export type ExistingWordPressDraft = {
	id: string | number;
	title: string;
	modified?: string;
	url?: string;
	featuredImage?: string;
	content?: string;
};

type BlogPublishTarget = 'wordpress' | 'local';

export type ArticleAssessment = {
	passed?: boolean;
	metrics?: Record<string, unknown>;
	failures?: string[];
};

type GeneratedArticle = {
	article: string;
	assessment: ArticleAssessment;
	requestCount: number;
	imageBrief: string;
	imageSearchTerms: string[];
	imageAltText: string;
	usage: Omit<GeminiUsage, 'model' | 'requestCount'>;
};

type ImageMetadata = {
	imageBrief: string;
	imageSearchTerms: string[];
	imageAltText: string;
};

type GeminiRequestOptions = {
	maxOutputTokens?: number;
	responseMimeType?: string;
	responseSchema?: unknown;
	systemInstruction?: string;
};

type GeminiTextResponse = {
	text: string;
	usage: Omit<GeminiUsage, 'model' | 'requestCount'>;
};

export async function getExistingWordPressDrafts(siteName: string): Promise<ExistingWordPressDraft[]> {
	const config = getFullPixelatedConfig();
	const wordpress = config.integrations?.wordpress;
	const site = await getSiteConfig(siteName);
	const blogUrl = String(site?.blog_url || '').trim();
	const wordpressSite = blogUrl ? new URL(blogUrl).hostname : wordpress?.site;
	if (!wordpress?.apiToken || !wordpressSite) throw new Error('WordPress site is not configured');
	const url = buildUrl({
		baseUrl: wordpress.baseURL ?? 'https://public-api.wordpress.com/rest/v1/sites/',
		pathSegments: [wordpressSite, 'posts'],
		params: { status: 'draft', number: 100 },
	});
	const response = await smartFetch(url, {
		timeout: 60000,
		retries: 0,
		requestInit: { headers: { Authorization: `Bearer ${wordpress.apiToken}` } },
	});
	const posts = response && typeof response === 'object' && Array.isArray((response as { posts?: unknown[] }).posts)
		? (response as { posts: Array<Record<string, unknown>> }).posts
		: [];
	return posts.flatMap((post) => {
		const id = post.ID ?? post.id;
		const title = typeof post.title === 'string' ? post.title.replace(/<[^>]*>/g, '').trim() : '';
		if ((typeof id !== 'string' && typeof id !== 'number') || !title) return [];
		return [{
			id,
			title,
			modified: typeof post.modified === 'string' ? post.modified : undefined,
			url: typeof post.URL === 'string' ? post.URL : undefined,
			featuredImage: typeof post.featured_image === 'string' ? post.featured_image : undefined,
			content: typeof post.content === 'string' ? post.content : undefined,
		}];
	});
}

async function requestGeminiText(apiKey: string, prompt: string, options: GeminiRequestOptions = {}): Promise<GeminiTextResponse> {
	const url = buildUrl({
		baseUrl: 'https://generativelanguage.googleapis.com',
		pathSegments: ['v1beta', 'models', 'gemini-2.5-flash:generateContent'],
		params: { key: apiKey },
	});
	const requestBody = {
		...(options.systemInstruction ? { systemInstruction: { parts: [{ text: options.systemInstruction }] } } : {}),
		contents: [{ parts: [{ text: prompt }] }],
		generationConfig: {
			temperature: 0.7,
			maxOutputTokens: options.maxOutputTokens ?? 8192,
			...(options.responseMimeType ? { responseMimeType: options.responseMimeType } : {}),
			...(options.responseSchema ? { responseSchema: options.responseSchema } : {}),
		},
	};
	if (debug) {
		console.info('========== GEMINI REQUEST METADATA ==========', JSON.stringify({
			model: 'gemini-2.5-flash',
			temperature: requestBody.generationConfig.temperature,
			maxOutputTokens: requestBody.generationConfig.maxOutputTokens,
			responseMimeType: options.responseMimeType,
			hasResponseSchema: Boolean(options.responseSchema),
			hasSystemInstruction: Boolean(options.systemInstruction),
		}));
		console.info('========== GEMINI REQUEST PROMPT ==========', prompt);
	}
	const response = await smartFetch(url, {
		timeout: 120000,
		retries: 0,
		requestInit: {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(requestBody),
		},
	});
	const candidates = Array.isArray(response.candidates) ? response.candidates : [];
	if (debug) {
		console.info('========== GEMINI RESPONSE METADATA ==========', JSON.stringify({
			responseId: response.responseId,
			modelVersion: response.modelVersion,
			usageMetadata: response.usageMetadata,
			promptFeedback: response.promptFeedback,
			candidateCount: candidates.length,
			candidates: candidates.map((candidate: { finishReason?: string; finishMessage?: string; safetyRatings?: unknown; citationMetadata?: unknown; content?: { parts?: Array<{ text?: string }> } }, index: number) => ({
				index,
				finishReason: candidate.finishReason,
				finishMessage: candidate.finishMessage,
				safetyRatings: candidate.safetyRatings,
				citationMetadata: candidate.citationMetadata,
				contentPartCount: candidate.content?.parts?.length || 0,
				contentTextLength: candidate.content?.parts?.reduce((length, part) => length + (part.text?.length || 0), 0) || 0,
			})),
		}));
	}
	const responseText = candidates[0]?.content?.parts?.map((part: { text?: string }) => part.text || '').join('').trim();
	if (!responseText) throw new Error('Gemini returned no response content');
	if (debug) console.info('========== GEMINI RESPONSE ==========', responseText);
	const usageMetadata = response.usageMetadata as Record<string, unknown> | undefined;
	const tokenCount = (value: unknown): number => typeof value === 'number' && Number.isFinite(value) ? value : 0;
	return {
		text: responseText,
		usage: {
			promptTokenCount: tokenCount(usageMetadata?.promptTokenCount),
			candidatesTokenCount: tokenCount(usageMetadata?.candidatesTokenCount),
			totalTokenCount: tokenCount(usageMetadata?.totalTokenCount),
			thoughtsTokenCount: tokenCount(usageMetadata?.thoughtsTokenCount),
			cachedContentTokenCount: tokenCount(usageMetadata?.cachedContentTokenCount),
		},
	};
}

function parseImageMetadata(responseText: string): ImageMetadata {
	const normalized = responseText.trim()
		.replace(/^```(?:json)?\s*/i, '')
		.replace(/\s*```$/i, '')
		.trim();
	const parsed = JSON.parse(normalized) as Partial<ImageMetadata>;
	const imageBrief = typeof parsed.imageBrief === 'string' ? parsed.imageBrief.trim() : '';
	const imageSearchTerms = Array.isArray(parsed.imageSearchTerms)
		? parsed.imageSearchTerms.filter((term): term is string => typeof term === 'string' && term.trim().length > 0).map((term) => term.trim())
		: [];
	const imageAltText = typeof parsed.imageAltText === 'string' ? parsed.imageAltText.trim() : '';
	if (!imageBrief || imageSearchTerms.length < 3 || !imageAltText) {
		throw new Error('Gemini image metadata was incomplete');
	}
	return { imageBrief, imageSearchTerms, imageAltText };
}

async function generateImageMetadata(apiKey: string, entry: BlogCalendarEntry, article: string): Promise<GeminiTextResponse & ImageMetadata> {
	const response = await requestGeminiText(apiKey, [
		'Create image metadata for this completed blog post. Do not edit or summarize the article.',
		'imageBrief must describe a realistic stock photograph suitable for the article.',
		'imageSearchTerms must contain at least three concise stock-photo search terms.',
		'Do not request or describe an AI-generated image.',
		'imageAltText must be accessible alternative text for the selected stock image.',
		'Return only a valid JSON object with exactly these properties: imageBrief, imageSearchTerms, and imageAltText.',
		`Title: ${entry.title}`,
		`Article:\n\n${article}`,
	].join('\n\n'), {
		maxOutputTokens: 2048,
		responseMimeType: 'application/json',
	});
	return {
		...response,
		...parseImageMetadata(response.text),
	};
}

async function generateArticle(entry: BlogCalendarEntry, calendar: BlogCalendarData, apiKey: string, blogLinkCatalog: WordPressBlogLink[] = [], siteLinkCatalog: SiteLink[] = [], externalSearchCatalog: GoogleSearchResult[] = [], repetitionContext: WordPressBlogPostContext[] = [], includeImageMetadata = true): Promise<GeneratedArticle> {
	const criteria = calendar.blogCalendarConfig?.criteria || {};
	const normalizedObjectiveCriteria = normalizeObjectiveCriteria(criteria.objectiveCriteria || {});
	const minimumWords = normalizedObjectiveCriteria.minimumWords ?? 1000;
	const maximumWords = normalizedObjectiveCriteria.maximumWords ?? 1500;
	const minimumBlogLinks = normalizedObjectiveCriteria.minimumBlogLinks ?? 0;
	const minimumSiteLinks = normalizedObjectiveCriteria.minimumSiteLinks ?? 0;
	const minimumExternalLinks = normalizedObjectiveCriteria.minimumExternalLinks ?? 0;
	const draftMinimum = Math.ceil(minimumWords * 1.25);
	const draftMaximum = Math.ceil(maximumWords * 1.25);
	const draftResponse = await requestGeminiText(apiKey, [
		`Write a blog post about this topic: ${entry.title}.`, 
        `Target an education level of 8th grade or below.`,
        `Write in natural, conversational prose that sounds clear when read aloud.`,
        // `Begin directly with the topic and do not greet or address the audience.`,
        `Markdown formatted level 2 section headers should be used appropriately to structure the content.`,
		`Produce a minimum of ${draftMinimum} words and a maximum of ${draftMaximum} words. Return only the article.`,
	].join('\n\n'), { maxOutputTokens: 32768 });
	let article = draftResponse.text.trim();
	const enrichmentResponse = await requestGeminiText(apiKey, [
		'Edit this existing article; do not rewrite it from scratch, summarize it, or shorten it. Preserve its useful substance and approximately its current length.',
		`Add a Call-To-Action (CTA) section at the end of the blog post under the exact Markdown heading ## ${normalizedObjectiveCriteria.requiredCallToActionHeading || 'Schedule an appointment today'}.  The CTA should be a short, conversational paragraph of 4 to 6 sentences explaining why someone with this article's topic or need should contact the business. After the paragraph, place this exact Markdown link on its own line: [Contact us](${normalizedObjectiveCriteria.requiredCallToActionLink || ''}). Do not invent claims, guarantees, pricing, or results.`,
		`Add exactly ${minimumBlogLinks} relevant blog-post links using only exact title and URL pairs from the catalog. Add exactly ${minimumSiteLinks} relevant non-CTA site-page links using only exact title and URL pairs from the catalog. Do not invent or alter URLs.`,
		`Blog-link catalog:\n${JSON.stringify(blogLinkCatalog.slice(0, 6))}`,
		`Site-page catalog:\n${JSON.stringify(siteLinkCatalog)}`,
		'Return only the revised article.',
		`Article:\n\n${article}`,
	].join('\n\n'), { maxOutputTokens: 32768 });
	article = enrichmentResponse.text.trim();
	const externalResponse = await requestGeminiText(apiKey, [
		'Edit this existing article; do not rewrite it from scratch, summarize it, or shorten it. Preserve its useful substance, all internal links, and the CTA.',
		`Add exactly ${minimumExternalLinks} relevant authoritative external links using only exact URLs from this pre-identified search-result catalog. Format each as a Markdown link with descriptive anchor text, using the exact catalog URL. Put each source link in the same paragraph as the factual claim it supports.`,
		`Pre-identified external search-result catalog:\n${JSON.stringify(externalSearchCatalog)}`,
		'Return only the revised article.',
		`Article:\n\n${article}`,
	].join('\n\n'), { maxOutputTokens: 32768 });
	article = externalResponse.text.trim();
	const repetitionExclusions = repetitionContext.map((post) => ({
		title: post.title,
		content: post.content,
	}));
	const repetitionResponse = await requestGeminiText(apiKey, [
        'Revise this article for originality while preserving its substance, all URLs and anchor text, CTA, and approximately its current length. Do not summarize or shorten it. ',
        'Make this article materially different from every prior post in language, structure, word choice, and rhythm. Vary the opening, section progression, section headings, paragraph shapes, transitions, examples, analogies, conclusion, CTA framing, and ending. Do not reuse recognizable patterns from the prior posts. Choose a distinctly different narrative approach and organization while preserving the article\'s topic, useful substance, required links, and CTA.',
		`Prior complete posts for repetition avoidance:\n${JSON.stringify(repetitionExclusions)}`,
		'Return only the revised article.',
		`Article:\n\n${article}`,
	].join('\n\n'), { maxOutputTokens: 32768 });
	article = repetitionResponse.text.trim();
	const measuredWords = article.split(/\s+/).filter(Boolean).length;
	let lengthResponseUsage = {
		promptTokenCount: 0,
		candidatesTokenCount: 0,
		totalTokenCount: 0,
		thoughtsTokenCount: 0,
		cachedContentTokenCount: 0,
	};
	if (measuredWords !== 0 && (measuredWords > maximumWords || measuredWords < minimumWords)) {
		const difference = measuredWords > maximumWords ? measuredWords - maximumWords : minimumWords - measuredWords;
		const lengthResponse = await requestGeminiText(apiKey, [
			measuredWords > maximumWords
				? `Reduce the blog post to a required minimum of ${minimumWords} words and maximum of ${maximumWords} words by removing ${difference} words from the post.`
				: `Increase the blog post to a required minimum of ${minimumWords} words and maximum of ${maximumWords} words by adding ${difference} words to the post.`,
			'Do not add, remove, or alter any URL or anchor text; preserve the exact CTA heading and link.',
			measuredWords > maximumWords
				? 'Tighten redundant examples, filler transitions, and repeated caveats first.'
				: 'Expand existing explanations, examples, and transitions with the minimum necessary additions.',
			'Keep the intro hook, every existing section, the CTA block, and all Markdown URLs intact. Return only the revised article.',
			`Article:\n\n${article}`,
		].join('\n\n'), { maxOutputTokens: 32768 });
		article = lengthResponse.text.trim();
		lengthResponseUsage = lengthResponse.usage;
	}
	const articleLinks = Array.from(article.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g), (match) => ({ anchor: match[1], url: match[2] }));
	const wordCount = article.split(/\s+/).filter(Boolean).length;
	const blogLinksIncluded = articleLinks.filter((link) => blogLinkCatalog.some((catalogLink) => catalogLink.url === link.url)).length;
	const siteLinksIncluded = articleLinks.filter((link) => siteLinkCatalog.some((siteLink) => siteLink.url === link.url)).length;
	const externalLinksIncluded = articleLinks.filter((link) => externalSearchCatalog.some((searchResult) => searchResult.url === link.url)).length;
	const requiredCallToActionLink = normalizedObjectiveCriteria.requiredCallToActionLink || '';
	const requiredCallToActionHeading = normalizedObjectiveCriteria.requiredCallToActionHeading || '';
	const assessment: ArticleAssessment = {
		passed: wordCount >= minimumWords && wordCount <= maximumWords
			&& blogLinksIncluded >= minimumBlogLinks
			&& siteLinksIncluded >= minimumSiteLinks
			&& externalLinksIncluded >= minimumExternalLinks
			&& article.includes(requiredCallToActionHeading)
			&& article.includes(requiredCallToActionLink),
		metrics: {
			wordCount,
			blogLinksIncluded,
			siteLinksIncluded,
			externalLinksIncluded,
			callToActionIncluded: article.includes(requiredCallToActionLink),
			requiredCallToActionHeadingIncluded: article.includes(requiredCallToActionHeading),
			requiredCallToActionLinkIncluded: article.includes(requiredCallToActionLink),
		},
		failures: [],
	};
	let imageMetadata: ImageMetadata = {
		imageBrief: entry.imageBrief || entry.title,
		imageSearchTerms: entry.imageSearchTerms?.length ? entry.imageSearchTerms : [entry.title],
		imageAltText: entry.title,
	};
	let imageMetadataUsage = {
		promptTokenCount: 0,
		candidatesTokenCount: 0,
		totalTokenCount: 0,
		thoughtsTokenCount: 0,
		cachedContentTokenCount: 0,
	};
	if (includeImageMetadata) {
		try {
			const imageResponse = await generateImageMetadata(apiKey, entry, article);
			imageMetadata = {
				imageBrief: imageResponse.imageBrief,
				imageSearchTerms: imageResponse.imageSearchTerms,
				imageAltText: imageResponse.imageAltText,
			};
			imageMetadataUsage = imageResponse.usage;
		} catch (error) {
			console.error('[blog-generator] Unable to generate image metadata; using calendar fallback', {
				calendarId: entry.id,
				error: error instanceof Error ? error.message : error,
			});
		}
	}
	return {
		article,
		assessment,
		requestCount: 4 + (lengthResponseUsage.totalTokenCount > 0 ? 1 : 0) + (includeImageMetadata ? 1 : 0),
		...imageMetadata,
		usage: {
			promptTokenCount: draftResponse.usage.promptTokenCount + enrichmentResponse.usage.promptTokenCount + externalResponse.usage.promptTokenCount + repetitionResponse.usage.promptTokenCount + lengthResponseUsage.promptTokenCount + imageMetadataUsage.promptTokenCount,
			candidatesTokenCount: draftResponse.usage.candidatesTokenCount + enrichmentResponse.usage.candidatesTokenCount + externalResponse.usage.candidatesTokenCount + repetitionResponse.usage.candidatesTokenCount + lengthResponseUsage.candidatesTokenCount + imageMetadataUsage.candidatesTokenCount,
			totalTokenCount: draftResponse.usage.totalTokenCount + enrichmentResponse.usage.totalTokenCount + externalResponse.usage.totalTokenCount + repetitionResponse.usage.totalTokenCount + lengthResponseUsage.totalTokenCount + imageMetadataUsage.totalTokenCount,
			thoughtsTokenCount: draftResponse.usage.thoughtsTokenCount + enrichmentResponse.usage.thoughtsTokenCount + externalResponse.usage.thoughtsTokenCount + repetitionResponse.usage.thoughtsTokenCount + lengthResponseUsage.thoughtsTokenCount + imageMetadataUsage.thoughtsTokenCount,
			cachedContentTokenCount: draftResponse.usage.cachedContentTokenCount + enrichmentResponse.usage.cachedContentTokenCount + externalResponse.usage.cachedContentTokenCount + repetitionResponse.usage.cachedContentTokenCount + lengthResponseUsage.cachedContentTokenCount + imageMetadataUsage.cachedContentTokenCount,
		},
	};
}

export async function generateBlogPostsFromCalendar(
	calendarOrFormData: BlogCalendarData | FormData,
	providedFormData?: FormData
): Promise<BlogGenerationResult> {
	const formData = providedFormData || calendarOrFormData as FormData;
	const submittedCalendarJson = formData instanceof FormData ? formData.get('calendarJson') : null;
	const calendarProvided = providedFormData !== undefined || typeof submittedCalendarJson === 'string' && submittedCalendarJson.trim().length > 0;
	const requestedCount = Number.parseInt(String(formData.get('count') || '1'), 10);
	const count = Number.isFinite(requestedCount) && requestedCount > 0 ? requestedCount : 1;
	const operation = String(formData.get('operation') || 'generate');
	const updateModes = new Set(formData.getAll('updateMode').map((mode) => String(mode)));
	const selectedDraftIds = new Set(String(formData.get('draftIds') || '').split(',').map((id) => id.trim()).filter(Boolean));
	const isUpdate = operation === 'update' && selectedDraftIds.size > 0;
	if (isUpdate && updateModes.size === 0) throw new Error('At least one update mode must be selected');
	const siteName = String(formData.get('siteName') || '').trim();
	const config = getFullPixelatedConfig();
	const geminiApiKey = config.integrations?.googleGemini?.api_key;
	const wordpress = config.integrations?.wordpress;
	const magnific = config.integrations?.magnific;
	const cloudinary = config.integrations?.cloudinary;
	const site = siteName ? await getSiteConfig(siteName) : null;
	const publishTarget: BlogPublishTarget = site?.blog_publish_target === 'local' ? 'local' : 'wordpress';
	const configuredBlogUrl = String(site?.blog_url || '').trim();
	const blogUrl = configuredBlogUrl;
	const requiresGemini = !isUpdate || updateModes.has('content') || updateModes.has('metadata');
	if (requiresGemini && !geminiApiKey) throw new Error('Google Gemini API key not configured');
	if (publishTarget === 'wordpress' && !wordpress?.apiToken) throw new Error('WordPress API token is not configured');
	if (!calendarProvided && !site) throw new Error('Site is not configured');
	const wordpressSite = blogUrl ? new URL(blogUrl).hostname : wordpress?.site;
	if (publishTarget === 'wordpress' && !wordpressSite) throw new Error('WordPress site is not configured');
	let calendar: BlogCalendarData | undefined;
	if (calendarProvided) {
		if (providedFormData !== undefined) {
			calendar = calendarOrFormData as BlogCalendarData;
		} else {
			try {
				calendar = JSON.parse(String(submittedCalendarJson)) as BlogCalendarData;
			} catch (error) {
				throw new Error('Submitted blog calendar JSON is invalid', { cause: error });
			}
		}
	} else {
		if (!site) throw new Error('Site is not configured');
		const calendarPath = path.join(getBlogDataPath(site), 'blogcalendar.json');
		try {
			calendar = JSON.parse(await readFile(calendarPath, 'utf8')) as BlogCalendarData;
		} catch (error) {
			throw new Error(`Unable to load site blog calendar from ${calendarPath}`, { cause: error });
		}
	}

	const updatedCalendar: BlogCalendarData = {
		...calendar,
		blogCalendar: calendar.blogCalendar.map((entry) => ({ ...entry })),
	};
	const existingDraftContent = new Map<string, string>();
	if (isUpdate) {
		if (publishTarget === 'wordpress') {
			const existingDrafts = await getExistingWordPressDrafts(siteName);
			let syntheticCalendarId = updatedCalendar.blogCalendar.reduce((highest, entry) => Math.max(highest, entry.id), 0) + 1;
			for (const draft of existingDrafts) {
				if (!selectedDraftIds.has(String(draft.id))) continue;
				if (draft.content) existingDraftContent.set(String(draft.id), draft.content);
				const matchingEntry = updatedCalendar.blogCalendar.find((entry) => String(entry.postId) === String(draft.id))
					|| updatedCalendar.blogCalendar.find((entry) => normalizeBlogTitle(entry.title) === normalizeBlogTitle(draft.title));
				if (matchingEntry) {
					matchingEntry.postId = draft.id;
					continue;
				}
				updatedCalendar.blogCalendar.push({
					id: syntheticCalendarId++,
					targetPublishDate: '',
					title: draft.title,
					notes: [],
					status: 'draft',
					postId: draft.id,
				});
			}
		}
	}
	const entries = (isUpdate
		? updatedCalendar.blogCalendar.filter((entry) => entry.postId !== undefined && selectedDraftIds.has(String(entry.postId)))
		: updatedCalendar.blogCalendar.filter((entry) => entry.status === '')
	).slice(0, isUpdate ? selectedDraftIds.size : count);
	if (isUpdate && publishTarget === 'local' && updateModes.has('metadata')) {
		for (const entry of entries) {
			if (entry.postId === undefined) throw new Error(`Local blog post filename is missing for ${entry.title}`);
			existingDraftContent.set(String(entry.postId), await readLocalBlogPost(site!, entry.postId));
		}
	}
	const fetchedBlogLinkCatalog = publishTarget === 'local' && site?.blogRss
		? await getRssFeedPosts(site.blogRss, 100)
		: publishTarget === 'wordpress' && site?.blogRss
			? await getWordPressFeedPosts(site.blogRss, 100)
			: [];
	const initialRepetitionContext = publishTarget === 'local' && site?.blogRss
		? await getRssFeedPosts(site.blogRss, 3, { includeContent: true })
		: publishTarget === 'wordpress' && site?.blogRss
			? await getWordPressFeedPosts(site.blogRss, 3, { includeContent: true })
			: [];
	const blogLinkCatalog = fetchedBlogLinkCatalog.slice(0, 6);
	const repetitionContext: WordPressBlogPostContext[] = initialRepetitionContext
		.filter((post): post is WordPressBlogPostContext => 'content' in post && post.content.trim().length > 0)
		.map((post) => ({ title: post.title, url: post.url, content: post.content }));
	const siteLinkCatalog = publishTarget === 'local' && site?.url
		? await getSiteMapLinks(site.url)
		: publishTarget === 'wordpress'
			? await getSiteLinks(site)
			: [];
	if (debug) {
		console.info('[blog-generator] WordPress blog-link catalog', JSON.stringify({
			feedUrl: site?.blogRss || null,
			availableCount: fetchedBlogLinkCatalog.length,
			includedCount: blogLinkCatalog.length,
			links: blogLinkCatalog,
		}));
		console.info('[blog-generator] Site-link catalog', JSON.stringify({
			count: siteLinkCatalog.length,
			links: siteLinkCatalog,
		}));
	}
	const results: BlogGenerationResult['results'] = [];
	const usage: GeminiUsage = {
		model: 'gemini-2.5-flash',
		requestCount: 0,
		promptTokenCount: 0,
		candidatesTokenCount: 0,
		totalTokenCount: 0,
		thoughtsTokenCount: 0,
		cachedContentTokenCount: 0,
	};
	let processedEntryCount = 0;

	for (const entry of entries) {
		try {
			const shouldUpdateContent = !isUpdate || updateModes.has('content');
			const shouldUpdateMetadata = !isUpdate || updateModes.has('metadata');
			const shouldUpdateImage = !isUpdate || updateModes.has('image');
			let generatedArticle: GeneratedArticle | undefined;
			let imageMetadata: ImageMetadata = {
				imageBrief: entry.imageBrief || entry.title,
				imageSearchTerms: entry.imageSearchTerms?.length ? entry.imageSearchTerms : [entry.title],
				imageAltText: entry.imageAltText || entry.title,
			};
			if (shouldUpdateContent) {
				if (!geminiApiKey) throw new Error('Google Gemini API key not configured');
				const cleanTitle = entry.title
					.replace(/[^\w\s-]/g, ' ')
					.replace(/\s+/g, ' ')
					.trim();
				const noteSnippet = entry.notes.length > 0
					? entry.notes[0]
						.replace(/[^\w\s-]/g, ' ')
						.replace(/\s+/g, ' ')
						.trim()
					: '';
				const shortNoteKeywords = noteSnippet
					.split(/(?:[.;!?]|\b(?:and|or|with|for|in|at)\b)/i)[0]
					.split(/\s+/)
					.slice(0, 6)
					.join(' ');
				const combinedSearchCriteria = `${cleanTitle} ${shortNoteKeywords}`.trim();
				const searchCriteria = combinedSearchCriteria ? [combinedSearchCriteria] : [];
				const externalSearchCatalog = geminiApiKey
					? await googleSearchWithGeminiGrounding({
						apiKey: geminiApiKey,
						criteria: searchCriteria,
						count: 10,
						debug,
					})
					: [];
				generatedArticle = await generateArticle(
					entry,
					updatedCalendar,
					geminiApiKey,
					blogLinkCatalog,
					siteLinkCatalog,
					externalSearchCatalog,
					repetitionContext,
					shouldUpdateMetadata,
				);
				imageMetadata = {
					imageBrief: generatedArticle.imageBrief,
					imageSearchTerms: generatedArticle.imageSearchTerms,
					imageAltText: generatedArticle.imageAltText,
				};
				usage.requestCount += generatedArticle.usage.totalTokenCount > 0 ? generatedArticle.requestCount : 0;
				usage.promptTokenCount += generatedArticle.usage.promptTokenCount;
				usage.candidatesTokenCount += generatedArticle.usage.candidatesTokenCount;
				usage.totalTokenCount += generatedArticle.usage.totalTokenCount;
				usage.thoughtsTokenCount += generatedArticle.usage.thoughtsTokenCount;
				usage.cachedContentTokenCount += generatedArticle.usage.cachedContentTokenCount;
				if (debug) {
					console.info('[blog-generator] Gemini article accepted for draft', {
						calendarId: entry.id,
						title: entry.title,
						articleLength: generatedArticle.article.length,
					});
				}
			} else if (shouldUpdateMetadata) {
				if (!geminiApiKey) throw new Error('Google Gemini API key not configured');
				const existingContent = existingDraftContent.get(String(entry.postId));
				if (!existingContent) throw new Error('Unable to update metadata because the WordPress draft content was not available');
				const imageResponse = await generateImageMetadata(geminiApiKey, entry, existingContent);
				imageMetadata = {
					imageBrief: imageResponse.imageBrief,
					imageSearchTerms: imageResponse.imageSearchTerms,
					imageAltText: imageResponse.imageAltText,
				};
				usage.requestCount += imageResponse.usage.totalTokenCount > 0 ? 1 : 0;
				usage.promptTokenCount += imageResponse.usage.promptTokenCount;
				usage.candidatesTokenCount += imageResponse.usage.candidatesTokenCount;
				usage.totalTokenCount += imageResponse.usage.totalTokenCount;
				usage.thoughtsTokenCount += imageResponse.usage.thoughtsTokenCount;
				usage.cachedContentTokenCount += imageResponse.usage.cachedContentTokenCount;
			}
			let imageStatus: 'selected' | 'not-found' = 'not-found';
			let magnificImage: MagnificStockImage | null = null;
			let wordpressMediaId: string | number | undefined;
			const imageSearchTerms = imageMetadata.imageSearchTerms.length > 0
				? imageMetadata.imageSearchTerms
				: [entry.title, imageMetadata.imageBrief].filter((term) => term.trim().length > 0);
			if (shouldUpdateImage && publishTarget === 'local' && !magnific?.apiKey) {
				throw new Error('Magnific API key is required for local blog posts');
			}
			if (shouldUpdateImage && magnific?.apiKey && imageSearchTerms.length > 0) {
				magnificImage = await findMagnificStockImage(magnific.apiKey, {
					title: entry.title,
					imageBrief: imageMetadata.imageBrief,
					searchTerms: imageSearchTerms,
				});
				if (magnificImage) imageStatus = 'selected';
			}
			let postId = entry.postId;
			if (publishTarget === 'local') {
				if (shouldUpdateContent && generatedArticle) {
					postId = await writeLocalBlogPost(site!, entry, generatedArticle.article);
				}
			} else {
				if (!wordpress?.apiToken || !wordpressSite) throw new Error('WordPress site is not configured');
				const publication = await publishWordPressBlogPost({
					entry,
					article: generatedArticle?.article,
					shouldUpdateContent,
					shouldUpdateImage,
					wordpressSite,
					apiToken: wordpress.apiToken,
					baseURL: wordpress.baseURL,
					cloudinary,
					magnificImage,
					imageAltText: imageMetadata.imageAltText,
					imageBrief: imageMetadata.imageBrief,
				});
				postId = publication.postId;
				wordpressMediaId = publication.wordpressMediaId;
			}
			if (postId === undefined) throw new Error('Blog post ID is required for an update');
			entry.status = 'draft';
			entry.postId = postId;
			entry.imageStatus = imageStatus;
			entry.imageBrief = imageMetadata.imageBrief;
			entry.imageSearchTerms = imageSearchTerms;
			entry.imageAltText = imageMetadata.imageAltText;
			if (magnificImage) {
				entry.magnificImage = {
					id: magnificImage.id,
					title: magnificImage.title,
					detailUrl: magnificImage.detailUrl,
					licenseUrl: magnificImage.licenseUrl,
					provider: magnificImage.provider,
					orientation: magnificImage.orientation,
				};
			}
			entry.wordpressMediaId = wordpressMediaId ?? entry.wordpressMediaId;
			if (generatedArticle) {
				repetitionContext.push({ title: entry.title, url: '', content: generatedArticle.article });
				if (repetitionContext.length > 3) repetitionContext.shift();
			}
			results.push({ calendarId: entry.id, title: entry.title, status: 'draft', postId, imageStatus, assessment: generatedArticle?.assessment });
		} catch (error) {
			results.push({
				calendarId: entry.id,
				title: entry.title,
				status: 'failed',
				error: error instanceof Error ? error.message : 'Unable to generate blog post',
			});
		} finally {
			processedEntryCount += 1;
			console.info(`[blog-generator] ${processedEntryCount}/${entries.length} ${results.at(-1)?.status === 'draft' ? 'completed' : 'failed'}: ${entry.title}`);
		}
	}

	return { calendar: updatedCalendar, results, usage };
}
