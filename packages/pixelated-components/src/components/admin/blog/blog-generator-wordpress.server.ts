"use server";

import {
	createWordPressDraft,
	type WordPressDraftResponse,
	updateWordPressDraft,
	uploadWordPressMedia,
} from '../../integrations/wordpress.functions';
import { prepareMagnificStockImage, type MagnificStockImage } from '../../integrations/magnific.server';
import type { BlogCalendarEntry } from './blog-generator.server';

type WordPressPublisherInput = {
	entry: BlogCalendarEntry;
	article?: string;
	shouldUpdateContent: boolean;
	shouldUpdateImage: boolean;
	wordpressSite: string;
	apiToken: string;
	baseURL?: string;
	cloudinary?: Parameters<typeof prepareMagnificStockImage>[1];
	magnificImage: MagnificStockImage | null;
	imageAltText: string;
	imageBrief: string;
};

export async function publishWordPressBlogPost(input: WordPressPublisherInput): Promise<{
	postId: string | number;
	wordpressMediaId?: string | number;
}> {
	let wordpressMediaId: string | number | undefined;
	if (input.shouldUpdateImage && input.magnificImage) {
		if (!input.cloudinary?.product_env) throw new Error('Cloudinary image transformation is not configured');
		const preparedImage = await prepareMagnificStockImage(input.magnificImage, input.cloudinary);
		const media = await uploadWordPressMedia({
			site: input.wordpressSite,
			apiToken: input.apiToken,
			baseURL: input.baseURL,
			filename: `blog-${input.entry.id}.webp`,
			buffer: preparedImage.buffer,
			mimeType: preparedImage.mimeType,
			title: input.entry.title,
			altText: input.imageAltText || input.imageBrief || `${input.entry.title} featured image`,
			caption: input.magnificImage.title,
			description: `Featured stock photograph for "${input.entry.title}".`,
		});
		wordpressMediaId = media.media?.[0]?.ID ?? media.media?.[0]?.id;
		if (wordpressMediaId === undefined) throw new Error('WordPress media response did not include a media ID');
	}

	let postId = input.entry.postId;
	if (input.shouldUpdateContent || input.shouldUpdateImage) {
		let draft: WordPressDraftResponse;
		const draftInput = {
			site: input.wordpressSite,
			apiToken: input.apiToken,
			baseURL: input.baseURL,
			title: input.entry.title,
			...(input.entry.targetPublishDate ? { date: `${input.entry.targetPublishDate}T10:00:00` } : {}),
			featuredImageId: wordpressMediaId,
		};
		if (input.entry.postId !== undefined) {
			draft = await updateWordPressDraft(input.entry.postId, {
				...draftInput,
				...(input.shouldUpdateContent ? { content: input.article } : {}),
			});
		} else {
			if (!input.article) throw new Error('Unable to create a draft without generated article content');
			draft = await createWordPressDraft({
				...draftInput,
				content: input.article,
			});
		}
		postId = draft.ID ?? draft.id ?? input.entry.postId;
	}
	if (postId === undefined) throw new Error('WordPress draft response did not include a post ID');
	return { postId, wordpressMediaId };
}
