'use client';

import React, { useEffect, useState } from 'react';
import PropTypes, { InferProps } from 'prop-types';
import { usePixelatedConfig } from "../config/config.client";
import { SmartImage } from '../elements/smartimage';
import { Callout } from '../structure/callout';
import { Skeleton } from '../foundation/skeleton';
import { PageSection } from '../structure/page-blocks';
import { PageGridItem } from '../structure/page-blocks';
import type { BlogPostType } from './wordpress.functions';
import type { SiteInfo } from '../config/config.types';
import { contentfulValueToSlug } from '../integrations/contentful.delivery';
import { getServicePathPrefix } from '../elements/services.functions';
import { getCachedWordPressItems, getWordPressCategories, getWordPressCategoryList, type BlogPostCategoryType } from './wordpress.functions';
import { Loading, ToggleLoading } from '../foundation/loading';
import "./wordpress.css";
import { SchemaBlogPosting } from '../foundation/schema';
import { mapWordPressToBlogPosting } from '../integrations/wordpress.functions';
import { SmartErrorBoundary } from '../foundation/smarterrorboundary';

// https://microformats.org/wiki/h-entry

function decodeString(str: string) {
	const textarea = document.createElement('textarea');
	textarea.innerHTML = str;
	return textarea.value;
}




export function buildRelatedServiceReferences(post: BlogPostType, siteInfo?: SiteInfo | null) {
	if (!siteInfo?.services || !Array.isArray(siteInfo.services) || !siteInfo.url) {
		return [];
	}

	const baseUrl = siteInfo.url.replace(/\/$/, '');
	const prefix = getServicePathPrefix(siteInfo);
	const haystack = [
		post.title,
		post.excerpt,
		post.content,
		...(Array.isArray(post.categories) ? post.categories : []),
	].join(' ').toLowerCase();

	const matched = siteInfo.services
		.filter((service): service is NonNullable<typeof service> => service != null && typeof service.name === 'string')
		.map((service) => {
			const serviceName = String(service.name).trim();
			if (!serviceName) return null;
			const serviceSlug = contentfulValueToSlug({ value: serviceName });
			const serviceUrl = service.url
				? String(service.url)
				: serviceSlug
					? `${baseUrl}${prefix}/${serviceSlug}`
					: undefined;
			if (!serviceUrl) return null;
			if (haystack.includes(serviceName.toLowerCase())) {
				return { name: serviceName, url: serviceUrl };
			}
			return null;
		})
		.filter((item): item is { name: string; url: string } => Boolean(item));

	if (matched.length === 0) {
		return siteInfo.services
			.filter((service): service is NonNullable<typeof service> => service != null && typeof service.name === 'string')
			.map((service) => {
				const serviceName = String(service.name).trim();
				const serviceSlug = contentfulValueToSlug({ value: serviceName });
				const serviceUrl = service.url
					? String(service.url)
					: serviceSlug
						? `${baseUrl}${prefix}/${serviceSlug}`
						: undefined;
				return { name: serviceName, url: serviceUrl || '' };
			})
			.filter((item) => Boolean(item.url));
	}

	return matched;
}



/**
 * BlogPostList — Render a list of WordPress posts by fetching from the configured WordPress endpoint.
 *
 * @param {number} [props.count] - Maximum number of posts to fetch/display.
 * @param {boolean} [props.showCategories] - Whether to show category icons for each post.
 */
BlogPostList.propTypes = {
	/** Max number of posts to fetch/display */
	count: PropTypes.number,
	/** Show category icons next to posts */
	showCategories: PropTypes.bool,
};
export type BlogPostListType = InferProps<typeof BlogPostList.propTypes>;
export function BlogPostList(props: BlogPostListType) {

	const { count, showCategories = true } = props;
	const config = usePixelatedConfig();
	const site = config?.integrations?.wordpress?.site;
	const baseURL = config?.integrations?.wordpress?.baseURL;
	const [posts, setPosts] = useState<BlogPostType[]>([]);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		// If no site is configured, don't fetch
		if (!site) {
			console.warn('WordPress site not configured. Provide wordpress.site in config.');
			setLoading(false);
			return;
		}

		// Fetch posts from WordPress using the cached helper
		ToggleLoading({ show: true });
		(async () => {
			try {
				const params: { site: string; count?: number; baseURL?: string } = { site };
				if (count !== null && count !== undefined) params.count = count;
				if (baseURL !== null && baseURL !== undefined) params.baseURL = baseURL;
				const data = (await getCachedWordPressItems(params)) ?? [];
				const sorted = data.sort((a: BlogPostType, b: BlogPostType) => ((a.date ?? '') < (b.date ?? '')) ? 1 : -1);
				setPosts(sorted);
			} catch (error) {
				console.error('Error fetching WordPress posts:', error);
				setPosts([]);
			} finally {
				ToggleLoading({ show: false });
				setLoading(false);
			}
		})();
	}, [site, baseURL, count]);

	return (
		<SmartErrorBoundary boundaryName="BlogPostList">
			<Loading key="loading" />
			{loading && (
				<div className="blog-post-loading-list" aria-busy="true">
					{count === 1
						? <BlogSkeleton />
						: Array.from({ length: count ?? 4 }, (_, index) => (
							<BlogSkeleton key={`blog-post-loading-${index}`} />
						))}
				</div>
			)}
			{posts.map((post: BlogPostType) => (
				<PageGridItem key={post.ID}>
					<SchemaBlogPosting
						key={post.ID}
						post={mapWordPressToBlogPosting(post, false, buildRelatedServiceReferences(post, config?.siteInfo))}
					/>
					<BlogPostSummary
						ID={post.ID}
						title={post.title}
						date={post.date}
						excerpt={post.excerpt}
						URL={post.URL}
						categories={post.categories}
						featured_image={post.featured_image}
						showCategories={showCategories}
					/>
				</PageGridItem>
			))}
		</SmartErrorBoundary>
	);
}


/**
 * BlogPostCollection — Render selected WordPress posts as compact horizontal callouts.
 *
 * @param {string} [props.site] - WordPress site identifier (slug or domain).
 * @param {array} [props.postIds] - Post IDs to include in the collection.
 * @param {string} [props.baseURL] - Optional base URL for the WordPress API.
 */
BlogPostCollection.propTypes = {
	/** WordPress site identifier (slug or domain). */
	site: PropTypes.string.isRequired,
	/** Post IDs to include in the collection. */
	postIds: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.number])).isRequired,
	/** Optional base URL for the WordPress API. */
	baseURL: PropTypes.string,
};
export type BlogPostCollectionType = InferProps<typeof BlogPostCollection.propTypes>;
export function BlogPostCollection(props: BlogPostCollectionType) {
	const { site, postIds, baseURL } = props;
	const postIdsKey = (postIds ?? []).map((postId) => String(postId)).join(',');
	const [posts, setPosts] = useState<BlogPostType[]>([]);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		let mounted = true;
		const ids = (postIds ?? []).map((postId) => String(postId));

		if (!site || ids.length === 0) {
			setPosts([]);
			setLoading(false);
			return () => {
				mounted = false;
			};
		}

		(async () => {
			try {
				const fetchedPosts = (await getCachedWordPressItems({ site, baseURL: baseURL ?? undefined })) ?? [];
				const requestedIds = new Set(ids);
				const selectedPosts = fetchedPosts
					.filter((post) => requestedIds.has(String(post.ID)))
					.sort((first, second) => ((first.date ?? '') < (second.date ?? '')) ? 1 : -1);

				if (mounted) {
					setPosts(selectedPosts);
				}
			} catch (error) {
				console.error('Error fetching WordPress post collection:', error);
				if (mounted) {
					setPosts([]);
				}
			} finally {
				if (mounted) {
					setLoading(false);
				}
			}
		})();

		return () => {
			mounted = false;
		};
	}, [site, baseURL, postIdsKey]);

	return (
		<SmartErrorBoundary boundaryName="BlogPostCollection">
			<PageSection className="wordpress-post-collection" id="wordpress-post-collection" maxWidth="100%" columns={1}>
				{loading && (
					<div className="blog-post-loading-list" aria-busy="true">
						{(postIds ?? []).map((postId) => (
							<BlogSkeleton key={`blog-post-collection-loading-${String(postId)}`} />
						))}
					</div>
				)}
				{!loading && posts.map((post) => (
					<BlogPostCallout
						key={post.ID}
						post={post}
					/>
				))}
			</PageSection>
		</SmartErrorBoundary>
	);
}

/**
 * BlogPostCallout — Render a WordPress post as a compact horizontal callout.
 *
 * @param {object} [props.post] - WordPress post data.
 */
BlogPostCallout.propTypes = {
	/** WordPress post data. */
	post: PropTypes.shape({
		ID: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
		title: PropTypes.string,
		URL: PropTypes.string,
		featured_image: PropTypes.string,
	}).isRequired,
};
export type BlogPostCalloutType = InferProps<typeof BlogPostCallout.propTypes>;
export function BlogPostCallout(props: BlogPostCalloutType) {
	const postTitle = props.post?.title ? decodeString(props.post.title) : '';
	return (
		<Callout
			variant="grid"
			layout="horizontal"
			direction="left"
			gridColumns={{ left: 1, right: 5 }}
			img={props.post?.featured_image ?? undefined}
			imgAlt={postTitle}
			imgShape="square"
			title={postTitle}
			url={props.post?.URL ?? undefined}
			buttonText="" 
		/>
	);
}



function BlogSkeleton() {
	return (
		<div className="blog-post-loading">
			<div className="blog-post-loading-image">
				<Skeleton variant="rect" height={150} />
			</div>
			<div className="blog-post-loading-copy">
				<Skeleton lines={2} />
				<Skeleton lines={1} width="35%" />
				<Skeleton lines={7} />
			</div>
		</div>
	);
}



/**
 * BlogPostSummary — Render a compact summary card for a single WordPress post.
 *
 * @param {oneOfType} [props.ID] - Post ID (string or number).
 * @param {string} [props.title] - Post title.
 * @param {string} [props.date] - Post publish date (ISO string).
 * @param {string} [props.excerpt] - HTML excerpt to display as the summary.
 * @param {string} [props.URL] - Canonical URL for the post.
 * @param {object} [props.categories] - Categories object (keys -> category name) used to derive icons.
 * @param {string} [props.featured_image] - URL of the post's featured image.
 * @param {boolean} [props.showCategories] - Whether to render category icons beneath the summary.
 */
BlogPostSummary.propTypes = {
	/** Post ID (string or number) */
	ID: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
	/** Post title */
	title: PropTypes.string,
	/** Post publish date (ISO string) */
	date: PropTypes.string,
	/** HTML excerpt */
	excerpt: PropTypes.string,
	/** Canonical URL for the post */
	URL: PropTypes.string,
	/** Categories object used for icons */
	categories: PropTypes.object,
	/** Featured image URL */
	featured_image: PropTypes.string,
	/** Show categories flag */
	showCategories: PropTypes.bool,
};
export type BlogPostSummaryType = InferProps<typeof BlogPostSummary.propTypes>;
export function BlogPostSummary(props: BlogPostSummaryType) {
	const myCategoryImages = props.categories ? Object.entries(props.categories).map(
		([category, index]) => [category?.trim().toLowerCase().replace(/[ /]+/g, '-'), index]
	).sort() : [];
	const config = usePixelatedConfig();
	const myExcerpt = props.excerpt ? decodeString(props.excerpt).replace(/\[…\]/g, '<a href="' + (props.URL || '') + '" target="_blank" rel="noopener noreferrer">[…]</a>') : '';
	return (
		<div className="blog-post-summary" key={props.ID}>
			<article className="h-entry">
				<h2 className="p-name">
					<a className="u-url blog-post-url" href={props.URL || ''} target="_blank" rel="noopener noreferrer">
						{props.title ? decodeString(props.title) : ''}
					</a>
				</h2>
				<div className="dt-published">Published: {props.date ? new Date(props.date).toLocaleDateString() : ''}</div>
				{props.featured_image ? (
					<div className="article-body row-12col">
						<div className="article-featured-image grid-s1-e4">
							<SmartImage className="u-photo" src={props.featured_image} alt={props.title ? decodeString(props.title) : ''} title={props.title ? decodeString(props.title) : ''}
								sizes="(max-width: 480px) 100vw, (max-width: 768px) 50vw, 33vw"
								style={{}}
								cloudinaryEnv={config?.integrations?.cloudinary?.product_env ?? undefined}
								cloudinaryDomain={config?.integrations?.cloudinary?.baseUrl ?? undefined}
								cloudinaryTransforms={config?.integrations?.cloudinary?.transforms ?? undefined} />
						</div>
						<div className="article-excerpt grid-s4-e13">
							<div className="p-summary" dangerouslySetInnerHTML={{ __html: myExcerpt }} />
						</div>
					</div>
				) :
					<div className="article-excerpt grid-s1-e13">
						<div className="p-summary" dangerouslySetInnerHTML={{ __html: myExcerpt }} />
					</div>
				}
				{props.showCategories !== false && (
					<div>Categories:
						{myCategoryImages.map(([categoryImg, index]) => (
							<span className="p-category" key={categoryImg + "-" + index}>
								<SmartImage src={`/images/icons/${categoryImg}.png`} title={String(categoryImg)} alt={String(categoryImg)}
									cloudinaryEnv={config?.integrations?.cloudinary?.product_env ?? undefined}
									cloudinaryDomain={config?.integrations?.cloudinary?.baseUrl ?? undefined}
									cloudinaryTransforms={config?.integrations?.cloudinary?.transforms ?? undefined} />
							</span>
						))}
					</div>
				)}
			</article>
		</div>
	);
}



/**
 * BlogPostCategories — Render a compact list of category names or icons for a post.
 *
 * @param no props
 */
BlogPostCategories.propTypes = {
	/** no props */
};
export type BlogPostCategoriesType = InferProps<typeof BlogPostCategories.propTypes>;
export function BlogPostCategories(props: BlogPostCategoriesType) {
	const config = usePixelatedConfig();
	const site = config?.integrations?.wordpress?.site;
	const baseURL = config?.integrations?.wordpress?.baseURL;
	const [categories, setCategories] = useState<string[]>([]);

	useEffect(() => {
		if (!site) { return; }

		let mounted = true;
		getWordPressCategories({ site, baseURL })
			.then((fetched) => {
				if (!mounted || !Array.isArray(fetched)) {
					return;
				}
				setCategories(fetched);
			})
			.catch((error) => {
				console.warn('BlogPostCategories could not fetch categories:', error);
			});

		return () => {
			mounted = false;
		};
	}, [site, baseURL]);

	if (!categories || categories.length === 0) {
		return null;
	}

	const myCategoryImages = categories.map(
		(category) => (category && category !== "Uncategorized")
			? category.trim().toLowerCase().replace(/[ /]+/g, '-')
			: undefined
	).filter(Boolean).sort();

	return (
		<div className="blog-post-categories">
			<div>Categories: </div>
			{myCategoryImages.map((categoryImg, index) =>
				categoryImg ? (
					<span className="p-category" key={categoryImg + "-" + index}>
						<SmartImage className="u-photo" src={`/images/icons/${categoryImg}.png`} title={String(categoryImg)} alt={String(categoryImg)}
							cloudinaryEnv={config?.integrations?.cloudinary?.product_env ?? undefined}
							cloudinaryDomain={config?.integrations?.cloudinary?.baseUrl ?? undefined}
							cloudinaryTransforms={config?.integrations?.cloudinary?.transforms ?? undefined} />
					</span>
				) : null
			)}
		</div>
	);
}




/**
 * WordpressCategoryList — Render links to the categories for the configured WordPress site.
 */
WordpressCategoryList.propTypes = {
	/** Category names or slugs to exclude, matched case-insensitively. */
	excludeCategories: PropTypes.arrayOf(PropTypes.string),
};
export type WordpressCategoryListType = InferProps<typeof WordpressCategoryList.propTypes>;
export function WordpressCategoryList(props: WordpressCategoryListType) {
	const config = usePixelatedConfig();
	const site = config?.integrations?.wordpress?.site;
	const baseURL = config?.integrations?.wordpress?.baseURL;
	const [categories, setCategories] = useState<BlogPostCategoryType[]>([]);

	useEffect(() => {
		if (!site) return;

		let mounted = true;
		getWordPressCategoryList({ site, baseURL })
			.then((fetched) => {
				if (mounted && Array.isArray(fetched)) setCategories(fetched);
			})
			.catch((error) => {
				console.warn('WordpressCategoryList could not fetch categories:', error);
			});

		return () => {
			mounted = false;
		};
	}, [site, baseURL]);

	const excluded = new Set((props.excludeCategories ?? []).filter(Boolean).map((category) => category!.trim().toLowerCase()));
	const visibleCategories = categories
		.filter((category) => category.name.trim().toLowerCase() !== 'uncategorized')
		.filter((category) => !excluded.has(category.name.trim().toLowerCase()) && !excluded.has(category.slug.trim().toLowerCase()))
		.sort((first, second) => first.name.localeCompare(second.name));

	if (visibleCategories.length === 0 || !site) return null;

	const categorySite = site.replace(/^https?:\/\//, '').replace(/\/+$/, '');
	return (
		<nav className="wordpress-category-list" aria-label="Blog categories">
			<ul>
				{visibleCategories.map((category) => (
					<li key={category.id || category.slug}>
						<a href={`https://${categorySite}/category/${encodeURIComponent(category.slug)}/`}>
							{category.name}
						</a>
					</li>
				))}
			</ul>
		</nav>
	);
}
