import { mkdir, readFile, writeFile } from 'fs/promises';
import path from 'path';
import type { BlogCalendarEntry } from './blog-generator.server';

type LocalBlogSite = {
	localPath?: string;
};

function getLocalPostPath(site: LocalBlogSite, filename: string): string {
	if (!site.localPath) throw new Error('Site local path is not configured');
	if (!filename.endsWith('.md') || path.basename(filename) !== filename) {
		throw new Error('Local blog post ID must be a Markdown filename');
	}
	return path.join(site.localPath, 'public', 'data', 'blogposts', filename);
}

export function getBlogDataPath(site: LocalBlogSite): string {
	if (!site.localPath) throw new Error('Site local path is not configured');
	return path.join(site.localPath, 'public', 'data');
}

export function createLocalPostFilename(entry: BlogCalendarEntry): string {
	const titleSlug = entry.title
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '_')
		.replace(/^_+|_+$/g, '')
		.slice(0, 100);
	const dateMatch = entry.targetPublishDate.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
	const parsedDate = dateMatch
		? new Date(Number(dateMatch[1]), Number(dateMatch[2]) - 1, Number(dateMatch[3]))
		: new Date(`${entry.targetPublishDate}, ${new Date().getFullYear()}`);
	const date = Number.isNaN(parsedDate.getTime())
		? new Date()
		: parsedDate;
	const datePrefix = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
	return `${datePrefix}_${titleSlug || `blog-post-${entry.id}`}.md`;
}

export async function readLocalBlogPost(site: LocalBlogSite, postId: string | number): Promise<string> {
	if (typeof postId !== 'string') throw new Error('Local blog post ID must be a Markdown filename');
	try {
		return await readFile(getLocalPostPath(site, postId), 'utf8');
	} catch (error) {
		throw new Error(`Unable to read local blog post ${postId}`, { cause: error });
	}
}

export async function writeLocalBlogPost(
	site: LocalBlogSite,
	entry: BlogCalendarEntry,
	article: string,
): Promise<string> {
	const filename = typeof entry.postId === 'string' && entry.postId.endsWith('.md')
		? entry.postId
		: createLocalPostFilename(entry);
	const postPath = getLocalPostPath(site, filename);
	await mkdir(path.dirname(postPath), { recursive: true });
	await writeFile(postPath, `# ${entry.title}\n\n${article}`, 'utf8');
	return filename;
}
