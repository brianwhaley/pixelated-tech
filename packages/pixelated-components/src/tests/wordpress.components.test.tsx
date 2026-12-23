import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import React from 'react';
import {
	BlogPostList,
	BlogPostCollection,
	BlogPostCallout,
	BlogPostSummary,
	BlogPostCategories,
	WordpressCategoryList
} from '../components/integrations/wordpress.components';
import { getCachedWordPressItems } from '../components/integrations/wordpress.functions';
import * as wordpressFunctions from '../components/integrations/wordpress.functions';
import { renderWithProviders, createConfig } from '../test/test-utils';
import { pixelatedConfigFail } from '../test/test-data';

const wordpressSite = pixelatedConfigFail.integrations?.wordpress?.site;
const wordpressTestConfig = pixelatedConfigFail.test!.wordpress;

describe('WordPress Components', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe('WordpressCategoryList', () => {
		it('renders category links with slugs and excludes configured categories', async () => {
			vi.spyOn(wordpressFunctions, 'getWordPressCategoryList').mockResolvedValue([
				{ id: 1, name: 'News', slug: 'news', description: '', post_count: 2, feed_url: '' },
				{ id: 2, name: 'Internal', slug: 'internal', description: '', post_count: 1, feed_url: '' },
			]);

			const config = createConfig({ integrations: { wordpress: { site: wordpressTestConfig.componentSite } } });
			renderWithProviders(<WordpressCategoryList excludeCategories={['internal']} />, { config });

			await waitFor(() => {
				expect(screen.getByRole('link', { name: 'News' })).toHaveAttribute('href', 'https://example.com/category/news/');
				expect(screen.queryByRole('link', { name: 'Internal' })).not.toBeInTheDocument();
			});
		});

		it('does not render Uncategorized', async () => {
			vi.spyOn(wordpressFunctions, 'getWordPressCategoryList').mockResolvedValue([
				{ id: 1, name: 'Uncategorized', slug: 'uncategorized', description: '', post_count: 1, feed_url: '' },
			]);

			const config = createConfig({ integrations: { wordpress: { site: wordpressTestConfig.componentSite } } });
			const { container } = renderWithProviders(<WordpressCategoryList />, { config });

			await waitFor(() => expect(container.textContent).toBe(''));
		});
	});

	describe('getCachedWordPressItems', () => {
		it('should return undefined or array when called', async () => {
			const result = await getCachedWordPressItems({ site: wordpressSite });
			expect(result === undefined || Array.isArray(result)).toBe(true);
		});

		it('should handle missing site parameter', async () => {
			const result = await getCachedWordPressItems({ site: '' });
			expect(result).toBeUndefined();
		});

		it('should return undefined when site is omitted entirely', async () => {
			const result = await getCachedWordPressItems();
			expect(result).toBeUndefined();
		});
	});

	describe('BlogPostList Component', () => {
			it('renders a structural skeleton while posts are loading', async () => {
				const config = createConfig({
					integrations: {
						wordpress: {
							site: wordpressTestConfig.componentSite
						}
					}
				});
				let resolvePosts: ((posts: any[]) => void) | undefined;
				vi.spyOn(wordpressFunctions, 'getCachedWordPressItems').mockImplementation(
					() => new Promise((resolve) => { resolvePosts = resolve; })
				);

				const { container } = renderWithProviders(<BlogPostList />, { config });

				expect(container.querySelector('.blog-post-loading')).toBeInTheDocument();
				resolvePosts?.([]);
				await waitFor(() => {
					expect(container.querySelector('.blog-post-loading')).not.toBeInTheDocument();
				});
			});

			it('renders one consistent skeleton when count is one', () => {
				const config = createConfig({
					integrations: {
						wordpress: {
							site: wordpressTestConfig.componentSite
						}
					}
				});
				vi.spyOn(wordpressFunctions, 'getCachedWordPressItems').mockImplementation(
					() => new Promise(() => {})
				);

				const { container } = renderWithProviders(<BlogPostList count={1} />, { config });

				expect(container.querySelectorAll('.blog-post-loading')).toHaveLength(1);
			});

			it('renders the default number of consistent skeletons without a count', () => {
				const config = createConfig({
					integrations: {
						wordpress: {
							site: wordpressTestConfig.componentSite
						}
					}
				});
				vi.spyOn(wordpressFunctions, 'getCachedWordPressItems').mockImplementation(
					() => new Promise(() => {})
				);

				const { container } = renderWithProviders(<BlogPostList />, { config });

				expect(container.querySelectorAll('.blog-post-loading')).toHaveLength(4);
			});

			it('uses an explicit count for list skeletons', () => {
				const config = createConfig({
					integrations: {
						wordpress: {
							site: wordpressTestConfig.componentSite
						}
					}
				});
				vi.spyOn(wordpressFunctions, 'getCachedWordPressItems').mockImplementation(
					() => new Promise(() => {})
				);

				const { container } = renderWithProviders(<BlogPostList count={3} />, { config });

				expect(container.querySelectorAll('.blog-post-loading')).toHaveLength(3);
			});

			it('renders without throwing when WordPress config is present', async () => {
				const config = createConfig({
					integrations: {
						wordpress: {
							site: wordpressTestConfig.componentSite
						}
					}
				});

				vi.spyOn(wordpressFunctions, 'getCachedWordPressItems').mockResolvedValue([]);

				renderWithProviders(<BlogPostList />, { config });

				await waitFor(() => {
					expect(screen.queryByText('First Post')).not.toBeInTheDocument();
				});
			});

			it('renders no posts when config site is missing', async () => {
				const config = createConfig({ integrations: {} });
				const { container } = renderWithProviders(<BlogPostList />, { config });

				await waitFor(() => {
					expect(container.querySelector('.blog-post-summary')).not.toBeInTheDocument();
				});
			});

			it('passes showCategories prop correctly', async () => {
				const config = createConfig({
					integrations: {
						wordpress: {
							site: wordpressTestConfig.componentSite
						}
					}
				});

				vi.spyOn(wordpressFunctions, 'getCachedWordPressItems').mockResolvedValue([
					{
						ID: 1,
						title: 'First Post',
						excerpt: 'First excerpt',
						date: '2024-01-15',
						URL: 'https://example.com/post-1',
						categories: ['Technology', 'News'],
						featured_image: 'https://example.com/image1.jpg'
					}
				]);

				renderWithProviders(<BlogPostList showCategories={false} />, { config });

				await waitFor(() => {
					expect(screen.getByText('First Post')).toBeInTheDocument();
				});
			});
	});

	describe('BlogPostCollection Component', () => {
		it('filters to selected post IDs and sorts them newest first', async () => {
			const config = createConfig({ integrations: { wordpress: { site: wordpressTestConfig.configuredSite } } });
			vi.spyOn(wordpressFunctions, 'getCachedWordPressItems').mockResolvedValue([
				{
					ID: '1199',
					title: 'Older launch',
					date: '2024-01-01',
					URL: 'https://blog.example.com/older-launch',
					excerpt: '',
					categories: [],
				},
				{
					ID: '1500',
					title: 'Newest launch',
					date: '2024-03-01',
					URL: 'https://blog.example.com/newest-launch',
					excerpt: '',
					categories: [],
				},
				{
					ID: '9999',
					title: 'Unselected post',
					date: '2024-04-01',
					URL: 'https://blog.example.com/unselected-post',
					excerpt: '',
					categories: [],
				},
			]);

			renderWithProviders(
				<BlogPostCollection
					site="blog.pixelated.tech"
					postIds={[1199, 1500]}
				/>,
				{ config }
			);

			await waitFor(() => {
				expect(screen.getByRole('heading', { name: 'Newest launch' })).toBeInTheDocument();
				expect(screen.getByRole('heading', { name: 'Older launch' })).toBeInTheDocument();
				expect(screen.queryByText('Unselected post')).not.toBeInTheDocument();
			});

			const links = screen.getAllByRole('link');
			expect(links[0]).toHaveAttribute('href', 'https://blog.example.com/newest-launch');
			expect(links[1]).toHaveAttribute('href', 'https://blog.example.com/older-launch');
			expect(vi.mocked(wordpressFunctions.getCachedWordPressItems)).toHaveBeenCalledWith({
				site: wordpressTestConfig.blogSite,
				baseURL: undefined,
			});
		});
	});

	describe('BlogPostSummary Component', () => {
		const mockPost = {
			ID: 1,
			title: 'Test Post Title',
			excerpt: '<p>Test excerpt content</p>',
			date: '2024-01-15',
			URL: 'https://example.com/test-post',
			categories: { Testing: 1 }
		};

		it('should render post summary', () => {
			renderWithProviders(
				<BlogPostSummary 
					ID={mockPost.ID}
					title={mockPost.title}
					excerpt={mockPost.excerpt}
					date={mockPost.date}
					URL={mockPost.URL}
					categories={mockPost.categories}
				/>
			);
			expect(screen.getByText('Test Post Title')).toBeInTheDocument();
		});

    it('should render summary without featured image when none is provided', () => {
      const { container } = renderWithProviders(
        <BlogPostSummary 
          ID={mockPost.ID}
          title={mockPost.title}
          excerpt={mockPost.excerpt}
          date={mockPost.date}
          URL={mockPost.URL}
          categories={mockPost.categories}
          featured_image={undefined}
        />
      );
      expect(screen.getByText('Test Post Title')).toBeInTheDocument();
      expect(container.querySelector('.article-featured-image')).not.toBeInTheDocument();
    });

    it('should render a featured image when provided', () => {
      const { container } = renderWithProviders(
        <BlogPostSummary 
          ID={mockPost.ID}
          title={mockPost.title}
          excerpt={mockPost.excerpt}
          date={mockPost.date}
          URL={mockPost.URL}
          categories={mockPost.categories}
          featured_image='https://example.com/featured.jpg'
        />
      );
      expect(container.querySelector('.article-featured-image')).toBeInTheDocument();
    });

    it('should not render category icons when showCategories is false', () => {
      const { container } = renderWithProviders(
        <BlogPostSummary 
          ID={mockPost.ID}
          title={mockPost.title}
          excerpt={mockPost.excerpt}
          date={mockPost.date}
          URL={mockPost.URL}
          categories={mockPost.categories}
          showCategories={false}
        />
      );
      expect(container.querySelectorAll('.p-category').length).toBe(0);
    });

    it('should render without categories when categories prop is missing', () => {
      const { container } = renderWithProviders(
        <BlogPostSummary 
          ID={mockPost.ID}
          title={mockPost.title}
          excerpt={mockPost.excerpt}
          date={mockPost.date}
          URL={mockPost.URL}
        />
      );
      expect(container.querySelectorAll('.p-category').length).toBe(0);
    });

		it('renders a post through the shared Callout component', () => {
			const { container } = renderWithProviders(
				<BlogPostCallout post={{
					ID: mockPost.ID,
					title: mockPost.title,
					URL: mockPost.URL,
					featured_image: 'https://example.com/featured.jpg',
				}} />
			);

			expect(container.querySelector('.callout.grid.horizontal.left')).toBeInTheDocument();
			expect(container.querySelector('.callout-grid-1-5')).toBeInTheDocument();
			expect(screen.getByRole('heading', { name: 'Test Post Title' })).toBeInTheDocument();
			expect(screen.getByRole('img', { name: 'Test Post Title' })).toBeInTheDocument();
			expect(screen.getAllByRole('link')).toHaveLength(2);
		});
  });

  describe('BlogPostCategories Component', () => {
    it('fetches and renders categories from config', async () => {
      vi.spyOn(wordpressFunctions, 'getWordPressCategories').mockResolvedValue(['Technology', 'News']);

      const config = createConfig({
        integrations: {
          wordpress: {
            site: wordpressTestConfig.componentSite
          }
        }
      });

      renderWithProviders(<BlogPostCategories />, { config });

      await waitFor(() => {
        expect(screen.getByRole('img', { name: 'technology' })).toBeInTheDocument();
        expect(screen.getByRole('img', { name: 'news' })).toBeInTheDocument();
        expect(screen.queryByRole('img', { name: 'uncategorized' })).not.toBeInTheDocument();
      });
    });

		it('fetches categories from config when none are passed', async () => {
			vi.spyOn(wordpressFunctions, 'getWordPressCategories').mockResolvedValue(['Technology', 'News']);

			const config = createConfig({
				integrations: {
					wordpress: {
						site: wordpressTestConfig.componentSite
					}
				}
			});

			renderWithProviders(<BlogPostCategories />, { config });

			await waitFor(() => {
				expect(screen.getByRole('img', { name: 'technology' })).toBeInTheDocument();
				expect(screen.getByRole('img', { name: 'news' })).toBeInTheDocument();
			});
		});

		it('renders nothing when categories are empty and config is missing', () => {
			const config = createConfig({ integrations: {} });
			const { container } = renderWithProviders(<BlogPostCategories />, { config });
			expect(container.textContent).toBe('');
		});

		it('filters out Uncategorized categories', async () => {
			vi.spyOn(wordpressFunctions, 'getWordPressCategories').mockResolvedValue(['Technology', 'Uncategorized', 'News']);

			const config = createConfig({
				integrations: {
					wordpress: {
						site: wordpressTestConfig.componentSite
					}
				}
			});

			renderWithProviders(<BlogPostCategories />, { config });

			await waitFor(() => {
				expect(screen.getByRole('img', { name: 'technology' })).toBeInTheDocument();
				expect(screen.getByRole('img', { name: 'news' })).toBeInTheDocument();
				expect(screen.queryByRole('img', { name: 'uncategorized' })).not.toBeInTheDocument();
			});
		});
	});
});
