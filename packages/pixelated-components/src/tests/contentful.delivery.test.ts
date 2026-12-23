import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as contentfulModule from '../components/integrations/contentful.delivery';
import * as configModule from '../components/config/config';
import { pixelatedConfig } from '../test/test-data';

const mockContentfulApiProps = pixelatedConfig.integrations?.contentful!;

// Mock fetch globally
global.fetch = vi.fn();

describe('Contentful Delivery API', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		// console.error = vi.fn();
		// console.log = vi.fn();
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe('callContentfulDeliveryAPI', () => {
		it('should fetch and return JSON data', async () => {
			const mockData = { items: [], total: 0 };
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockData
			});

			const result = await contentfulModule.callContentfulDeliveryAPI({
				full_url: 'https://api.example.com/entries'
			});

			expect(result).toEqual(mockData);
		});

		it('should handle API errors', async () => {
			(global.fetch as any).mockRejectedValueOnce(new Error('Network error'));

			const result = await contentfulModule.callContentfulDeliveryAPI({
				full_url: 'https://api.example.com/error'
			});

			expect(result).toBeNull();
		});

		it('should handle non-OK response status', async () => {
			(global.fetch as any).mockResolvedValueOnce({
				ok: false,
				status: 404
			});

			const result = await contentfulModule.callContentfulDeliveryAPI({
				full_url: 'https://api.example.com/notfound'
			});

			expect(result).toBeNull();
		});
	});

	describe('getContentfulEntries', () => {
		const mockApiProps = {
			base_url: mockContentfulApiProps.base_url,
			space_id: mockContentfulApiProps.space_id,
			environment: mockContentfulApiProps.environment,
			delivery_access_token: mockContentfulApiProps.delivery_access_token
		};

		it('should fetch entries', async () => {
			const mockData = { items: [] };
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockData
			});

			const result = await contentfulModule.getContentfulEntries({
				apiProps: mockContentfulApiProps as any
			});

			expect(result).toEqual(mockData);
		});

		it('should include space_id in URL', async () => {
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => ({ items: [] })
			});

			await contentfulModule.getContentfulEntries({
				apiProps: mockContentfulApiProps as any
			});

			const callUrl = (global.fetch as any).mock.calls[0][0];
			expect(callUrl).toContain(mockContentfulApiProps.space_id);
		});

		it('should include delivery token in URL', async () => {
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => ({ items: [] })
			});

			await contentfulModule.getContentfulEntries({
				apiProps: mockContentfulApiProps as any
			});

			const callUrl = (global.fetch as any).mock.calls[0][0];
			expect(callUrl).toContain(mockContentfulApiProps.delivery_access_token);
		});

		it('should return null when required api props are missing', async () => {
			const result = await contentfulModule.getContentfulEntries({
				apiProps: {
					base_url: '',
					space_id: '',
					environment: '',
					delivery_access_token: '',
				},
			} as any);

			expect(result).toBeNull();
		});
	});

	describe('getContentfulEntriesByType', () => {
		const mockApiProps = {
			base_url: mockContentfulApiProps.base_url,
			space_id: mockContentfulApiProps.space_id,
			environment: mockContentfulApiProps.environment,
			delivery_access_token: mockContentfulApiProps.delivery_access_token
		};

		const mockEntries = {
			items: [
				{ sys: { contentType: { sys: { id: 'article' } } }, fields: { title: 'Article 1' } },
				{ sys: { contentType: { sys: { id: 'post' } } }, fields: { title: 'Post 1' } },
				{ sys: { contentType: { sys: { id: 'article' } } }, fields: { title: 'Article 2' } }
			]
		};

		it('should filter entries by content type', async () => {
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockEntries
			});

			const result = await contentfulModule.getContentfulEntriesByType({
				apiProps: mockContentfulApiProps as any,
				contentType: 'article'
			});

			expect(result.items).toHaveLength(2);
		});

		it('should return empty items if no type matches', async () => {
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockEntries
			});

			const result = await contentfulModule.getContentfulEntriesByType({
				apiProps: mockContentfulApiProps as any,
				contentType: 'nonexistent'
			});

			expect(result.items).toHaveLength(0);
		});
	});

	describe('getContentfulContentType', () => {
		const mockApiProps = {
			base_url: mockContentfulApiProps.base_url,
			space_id: mockContentfulApiProps.space_id,
			environment: mockContentfulApiProps.environment,
			delivery_access_token: mockContentfulApiProps.delivery_access_token
		};

		it('should fetch content type definition', async () => {
			const mockContentType = { sys: { id: 'article' }, fields: [] };
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockContentType
			});

			const result = await contentfulModule.getContentfulContentType({
				apiProps: mockContentfulApiProps as any,
				contentType: 'article'
			});

			expect(result).toEqual(mockContentType);
		});

		it('should throw when required api props are missing', async () => {
			await expect(contentfulModule.getContentfulContentType({
				apiProps: {
					base_url: '',
					space_id: '',
					environment: '',
					access_token: mockContentfulApiProps.delivery_access_token,
				},
				contentType: 'article',
			} as any)).rejects.toThrow('Contentful API properties not configured: base_url, space_id, or environment');
		});
	});

	describe('getContentfulEntryByEntryID', () => {
		const mockApiProps = {
			base_url: mockContentfulApiProps.base_url,
			space_id: mockContentfulApiProps.space_id,
			environment: mockContentfulApiProps.environment,
			delivery_access_token: mockContentfulApiProps.delivery_access_token
		};

		it('should fetch entry by ID', async () => {
			const mockEntry = { sys: { id: 'entry123' }, fields: { title: 'Test' } };
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockEntry
			});

			const result = await contentfulModule.getContentfulEntryByEntryID({
				apiProps: mockContentfulApiProps as any,
				entry_id: 'entry123'
			});

			expect(result).toEqual(mockEntry);
		});

		it('should throw when required api props are missing', async () => {
			await expect(contentfulModule.getContentfulEntryByEntryID({
				apiProps: {
					base_url: '',
					space_id: '',
					environment: '',
					delivery_access_token: mockContentfulApiProps.delivery_access_token,
				},
				entry_id: 'entry123',
			} as any)).rejects.toThrow('Contentful API properties not configured: base_url, space_id, or environment');
		});

		it('should include entry_id in URL', async () => {
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => ({})
			});

			await contentfulModule.getContentfulEntryByEntryID({
				apiProps: mockContentfulApiProps as any,
				entry_id: 'entry456'
			});

			const callUrl = (global.fetch as any).mock.calls[0][0];
			expect(callUrl).toContain('entry456');
		});

		it('should fetch asset by ID', async () => {
			const mockAsset = { sys: { id: 'asset123', createdAt: '2025-01-01T00:00:00Z' }, fields: { title: 'Hero video', description: 'Hero animation', file: { url: '//videos.ctfassets.net/asset123/video.mp4' } } };
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockAsset
			});

			const result = await contentfulModule.getContentfulAssetByAssetID({
				apiProps: mockContentfulApiProps as any,
				asset_id: 'asset123'
			});

			expect(result).toEqual(mockAsset);
			const callUrl = (global.fetch as any).mock.calls[0][0];
			expect(callUrl).toContain('assets/asset123');
		});
	});

	describe('getContentfulVideoMetadata', () => {
		const mockVideoApiProps = {
			base_url: mockContentfulApiProps.base_url,
			space_id: mockContentfulApiProps.space_id,
			environment: mockContentfulApiProps.environment,
			delivery_access_token: mockContentfulApiProps.delivery_access_token
		};

		it('should fetch asset metadata for a Contentful video URL', async () => {
			const videoUrl = 'https://videos.ctfassets.net/6ewno74sai9a/asset123/video.mp4';
			const mockAsset = {
				sys: { id: 'asset123', createdAt: '2025-01-01T00:00:00Z' },
				fields: {
					title: 'Hero video',
					description: 'Hero animation',
					file: {
						url: '//videos.ctfassets.net/6ewno74sai9a/asset123/video.mp4',
						details: { duration: 120 }
					}
				}
			};

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockAsset
			});

			const result = await contentfulModule.getContentfulVideoMetadata(videoUrl, mockVideoApiProps as any);

			expect(result).toEqual({
				contentUrl: videoUrl,
				title: 'Hero video',
				name: 'Hero video',
				description: 'Hero animation',
				uploadDate: '2025-01-01T00:00:00Z',
				duration: '120',
			});
		});

		it('should return null for non-Contentful video URLs', async () => {
			const result = await contentfulModule.getContentfulVideoMetadata('https://example.com/video.mp4', mockVideoApiProps as any);

			expect(result).toBeNull();
		});
	});

	describe('getContentfulEntryByField', () => {
		const mockCards = {
			items: [
				{ fields: { slug: 'article-one', title: 'Article 1' } },
				{ fields: { slug: 'article-two', title: 'Article 2' } },
				{ fields: { slug: 'article-three', title: 'Article 3' } }
			]
		};

		it('should find entry by field value', async () => {
			const result = await contentfulModule.getContentfulEntryByField({
				cards: mockCards,
				searchField: 'slug',
				searchVal: 'article-one'
			});

			expect(result).toEqual(mockCards.items[0]);
		});

		it('should be case-insensitive', async () => {
			const result = await contentfulModule.getContentfulEntryByField({
				cards: mockCards,
				searchField: 'slug',
				searchVal: 'ARTICLE-TWO'
			});

			expect(result).toEqual(mockCards.items[1]);
		});

		it('should return null if not found', async () => {
			const result = await contentfulModule.getContentfulEntryByField({
				cards: mockCards,
				searchField: 'slug',
				searchVal: 'nonexistent'
			});

			expect(result).toBeNull();
		});

		it('should handle URL encoded values', async () => {
			const result = await contentfulModule.getContentfulEntryByField({
				cards: mockCards,
				searchField: 'slug',
				searchVal: 'article%2Done'
			});

			expect(result).toEqual(mockCards.items[0]);
		});

		it('should handle missing field gracefully', async () => {
			const cardsWithMissing = {
				items: [
					{ fields: { title: 'No slug' } },
					{ fields: { slug: 'article-two', title: 'Article 2' } }
				]
			};

			const result = await contentfulModule.getContentfulEntryByField({
				cards: cardsWithMissing,
				searchField: 'slug',
				searchVal: 'article-two'
			});

			expect(result).toEqual(cardsWithMissing.items[1]);
		});
	});

	describe('getContentfulFieldValues', () => {
		const mockApiProps = {
			base_url: mockContentfulApiProps.base_url,
			space_id: mockContentfulApiProps.space_id,
			environment: mockContentfulApiProps.environment,
			delivery_access_token: mockContentfulApiProps.delivery_access_token
		};

		const mockEntries = {
			items: [
				{ sys: { contentType: { sys: { id: 'article' } } }, fields: { title: 'Title 1' } },
				{ sys: { contentType: { sys: { id: 'article' } } }, fields: { title: 'Title 2' } }
			]
		};

		it('should extract field values from entries', async () => {
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockEntries
			});

			const result = await contentfulModule.getContentfulFieldValues({
				apiProps: mockContentfulApiProps as any,
				contentType: 'article',
				field: 'title'
			});

			expect(Array.isArray(result)).toBe(true);
		});
	});

	describe('getContentfulProductSchema', () => {
		const mockApiProps = {
			base_url: mockContentfulApiProps.base_url,
			space_id: mockContentfulApiProps.space_id,
			environment: mockContentfulApiProps.environment,
			delivery_access_token: mockContentfulApiProps.delivery_access_token
		};

		it('should return null when product cannot be found', async () => {
			const mockResponse = { items: [] };
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulProductSchema({
				apiProps: mockContentfulApiProps as any,
				productId: 'MISSING_ID'
			});

			expect(result).toBeNull();
		});

		it('should fetch a product and build schema with resolved image URLs', async () => {
			const mockResponse = {
				items: [
					{
						sys: { contentType: { sys: { id: 'item' } } },
						fields: {
							id: 'PRD-001',
							title: 'Product 1',
							description: 'Great product',
							brand: 'BrandX',
							price: 19.99,
							quantity: 0,
							images: [ { sys: { id: 'img1' } } ]
						}
					}
				]
			};

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulProductSchema({
				apiProps: mockContentfulApiProps as any,
				productId: 'PRD-001',
				siteUrl: 'https://example.com/product',
				getAssetUrl: (id: string) => `https://assets.example.com/${id}`
			});

			expect(result).not.toBeNull();
			expect(result?.offers?.availability).toBe('https://schema.org/OutOfStock');
			expect(result?.image?.[0]).toBe('https://assets.example.com/img1');
		});

		it('should include sku, mpn, gtin, and shippingDetails when available', async () => {
			const mockResponse = {
				items: [
					{
						sys: { contentType: { sys: { id: 'item' } } },
						fields: {
							id: 'PRD-003',
							title: 'Product 3',
							description: 'Shippable product',
							brand: 'BrandZ',
							price: 49.99,
							quantity: 3,
							sku: 'SKU-123',
							mpn: 'MPN-123',
							gtin: 'GTIN-123',
							weight: 2.5,
							weightUnit: 'lb',
							images: []
						}
					}
				]
			};

			vi.spyOn(configModule, 'getClientOnlyPixelatedConfig').mockReturnValue({
				siteInfo: { name: 'Example Site', brand: { name: 'Example Brand' }, url: 'https://example.com' },
				routes: [{ path: '/returns', name: 'Returns' }]
			} as any);

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulProductSchema({
				apiProps: mockContentfulApiProps as any,
				productId: 'PRD-003',
				siteUrl: 'https://example.com/product3'
			});

			expect(result).not.toBeNull();
			expect(result?.sku).toBe('SKU-123');
			expect(result?.mpn).toBe('MPN-123');
			expect(result?.gtin).toBe('GTIN-123');
			expect(result?.brand?.name).toBe('BrandZ');
			expect(result?.shippingDetails).toEqual({ isShippable: true, weight: 2.5, weightUnit: 'lb' });
		});

		it('should preserve invalid gtin values and preserve sku/mpn', async () => {
			const mockResponse = {
				items: [
					{
						sys: { contentType: { sys: { id: 'item' } } },
						fields: {
							id: 'PRD-004',
							title: 'Product 4',
							description: 'Bad GTIN product',
							brand: 'BrandBad',
							price: 39.99,
							quantity: 2,
							sku: 'SKU-004',
							mpn: 'MPN-004',
							gtin: '616987S',
							images: []
						}
					}
				]
			};

			vi.spyOn(configModule, 'getClientOnlyPixelatedConfig').mockReturnValue({
				siteInfo: { name: 'Example Site', brand: { name: 'Example Brand' }, url: 'https://example.com' },
				routes: [{ path: '/returns', name: 'Returns' }]
			} as any);

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulProductSchema({
				apiProps: mockContentfulApiProps as any,
				productId: 'PRD-004',
				siteUrl: 'https://example.com/product4'
			});

			expect(result).not.toBeNull();
			expect(result?.sku).toBe('SKU-004');
			expect(result?.mpn).toBe('MPN-004');
			expect(result?.gtin).toBe('616987S');
		});

		it('should return product schema with in-stock availability when quantity is greater than zero', async () => {
			const mockResponse = {
				items: [
					{
						sys: { contentType: { sys: { id: 'item' } } },
						fields: {
							id: 'PRD-002',
							title: 'Product 2',
							description: 'Another product',
							brand: 'BrandY',
							price: 29.99,
							quantity: 5,
							images: []
						}
					}
				]
			};

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulProductSchema({
				apiProps: mockContentfulApiProps as any,
				productId: 'PRD-002',
				siteUrl: 'https://example.com/product2'
			});

			expect(result?.offers?.availability).toBe('https://schema.org/InStock');
		});
	});

	describe('contentfulValueToSlug and contentfulSlugToValue', () => {
		it('should convert value to slug-safe string and decode it back', () => {
			const slug = contentfulModule.contentfulValueToSlug({ value: 'Epoxy & Floors' });
			expect(slug).toBe('epoxy-&amp;-floors');

			const value = contentfulModule.contentfulSlugToValue({ slug });
			expect(value).toBe('epoxy & floors');
		});
	});

	describe('getContentfulAssetsFromEntries', () => {
		const mockImages = [
			{ sys: { id: 'image1' } },
			{ sys: { id: 'image2' } }
		];

		const mockAssets = [
			{
				sys: { id: 'image1' },
				fields: {
					file: { url: 'https://example.com/image1.jpg' },
					description: 'Image 1'
				}
			},
			{
				sys: { id: 'image2' },
				fields: {
					file: { url: 'https://example.com/image2.jpg' },
					description: 'Image 2'
				}
			}
		];

		it('should match images to assets and return URLs', async () => {
			const result = await contentfulModule.getContentfulAssetsFromEntries({
				images: mockImages,
				assets: mockAssets
			});

			expect(result).toHaveLength(2);
			expect(result[0].url).toContain('image1.jpg');
			expect(result[0].description).toBe('Image 1');
			expect(result[0].id).toBe('image1');
		});

	it('should normalize protocol-relative asset URLs to https', async () => {
		const result = await contentfulModule.getContentfulAssetsFromEntries({
			images: mockImages,
			assets: [
				{
					sys: { id: 'image1' },
					fields: {
						file: { url: '//images.ctfassets.net/test/image1.jpg' },
						description: 'Image 1'
					}
				}
			]
		});

		expect(result[0].url).toContain('https://images.ctfassets.net/test/image1.jpg');
	});

	it('should accept asset containers with items arrays', async () => {
		const result = await contentfulModule.getContentfulAssetsFromEntries({
			images: mockImages,
			assets: { items: mockAssets }
		});

		expect(result).toHaveLength(2);
		expect(result[1].url).toContain('image2.jpg');
	});

		it('returns video metadata without image query parameters', async () => {
			const result = await contentfulModule.getContentfulAssetsFromEntries({
				images: [{ sys: { id: 'video1' } }],
				assets: [{
					sys: { id: 'video1' },
					fields: {
						title: 'Project video',
						description: 'Project walkthrough',
						file: { url: 'https://example.com/project.mp4', contentType: 'video/mp4' },
					},
				}],
			});

			expect(result[0]).toEqual({
				id: 'video1',
				title: 'Project video',
				description: 'Project walkthrough',
				contentType: 'video/mp4',
				url: 'https://example.com/project.mp4',
			});
		});

		it('should return empty array if no matches', async () => {
			const result = await contentfulModule.getContentfulAssetsFromEntries({
				images: [{ sys: { id: 'nonexistent' } }],
				assets: mockAssets
			});

			expect(result).toHaveLength(0);
		});
	});

	describe('getContentfulAssets', () => {
		const mockApiProps = {
			base_url: mockContentfulApiProps.base_url,
			space_id: mockContentfulApiProps.space_id,
			environment: mockContentfulApiProps.environment,
			access_token: mockContentfulApiProps.delivery_access_token
		};

		it('should fetch assets', async () => {
			const mockAssets = { items: [] };
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockAssets
			});

			const result = await contentfulModule.getContentfulAssets({
				apiProps: mockContentfulApiProps as any
			});

			expect(result).toEqual(mockAssets);
		});

		it('should include assets endpoint in URL', async () => {
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => ({ items: [] })
			});

			await contentfulModule.getContentfulAssets({
				apiProps: mockContentfulApiProps as any
			});

			const callUrl = (global.fetch as any).mock.calls[0][0];
			expect(callUrl).toContain('/assets');
		});

		it('should filter assets by Contentful tag ID', async () => {
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => ({ items: [] })
			});

			await contentfulModule.getContentfulAssetsByTag({
				apiProps: mockContentfulApiProps as any,
				tag: 'gallery',
			});

			const callUrl = (global.fetch as any).mock.calls[0][0];
			expect(callUrl).toContain('metadata.tags.sys.id%5Bin%5D=gallery');
			expect(callUrl).toContain(`access_token=${mockContentfulApiProps.delivery_access_token}`);
			expect(callUrl).not.toContain('order=');
		});

		it('should sort assets by title by default', async () => {
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => ({ items: [
					{ fields: { title: 'Zinc railing' } },
					{ fields: { title: 'Aluminum railing' } },
				] })
			});

			const result = await contentfulModule.getContentfulAssetsByTag({
				apiProps: mockContentfulApiProps as any,
				tag: 'gallery',
			});

			expect(result?.items.map((item: any) => item.fields.title)).toEqual(['Aluminum railing', 'Zinc railing']);
		});

		it('should support a custom asset ordering field', async () => {
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => ({ items: [
					{ fields: { title: 'First', description: 'Zinc' } },
					{ fields: { title: 'Second', description: 'Aluminum' } },
				] })
			});

			const result = await contentfulModule.getContentfulAssetsByTag({
				apiProps: mockContentfulApiProps as any,
				tag: 'gallery',
				orderBy: 'description',
			});

			expect(result?.items.map((item: any) => item.fields.description)).toEqual(['Aluminum', 'Zinc']);
		});

		it('should return null when tagged asset configuration is incomplete', async () => {
			const result = await contentfulModule.getContentfulAssetsByTag({
				apiProps: {
					base_url: '',
					space_id: '',
					environment: '',
					delivery_access_token: '',
				} as any,
				tag: 'gallery',
			});

			expect(result).toBeNull();
		});
	});

	describe('getContentfulAssetURLs', () => {
		const mockApiProps = {
			base_url: mockContentfulApiProps.base_url,
			space_id: mockContentfulApiProps.space_id,
			environment: mockContentfulApiProps.environment,
			delivery_access_token: mockContentfulApiProps.delivery_access_token
		};

		const mockAssets = {
			items: [
				{
					fields: {
						file: { url: 'https://example.com/asset1.jpg' },
						description: 'Asset 1'
					}
				},
				{
					fields: {
						file: { url: 'https://example.com/asset2.png' },
						description: 'Asset 2'
					}
				}
			]
		};

		it('should return array of asset URLs', async () => {
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockAssets
			});

			const result = await contentfulModule.getContentfulAssetURLs({
				apiProps: mockContentfulApiProps as any
			});

			expect(Array.isArray(result)).toBe(true);
			expect(result).toHaveLength(2);
		});

		it('should include query parameters', async () => {
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockAssets
			});

			const result = await contentfulModule.getContentfulAssetURLs({
				apiProps: mockContentfulApiProps as any
			});

			expect(result[0].image).toContain('fm=webp');
			expect(result[0].image).toContain('q=50');
		});

		it('should include image alt text', async () => {
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockAssets
			});

			const result = await contentfulModule.getContentfulAssetURLs({
				apiProps: mockContentfulApiProps as any
			});

			expect(result[0].imageAlt).toBe('Asset 1');
			expect(result[1].imageAlt).toBe('Asset 2');
		});

		it('should skip malformed assets and handle an unavailable response', async () => {
			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => ({
					items: [
						{ fields: { file: { url: 'https://example.com/valid.jpg' } } },
						{ fields: { title: 'Missing file URL' } },
						{},
					]
				})
			});

			const validResult = await contentfulModule.getContentfulAssetURLs({
				apiProps: mockContentfulApiProps as any
			});
			expect(validResult).toHaveLength(1);

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => null
			});

			const emptyResult = await contentfulModule.getContentfulAssetURLs({
				apiProps: mockContentfulApiProps as any
			});
			expect(emptyResult).toEqual([]);
		});
	});

	describe('getContentfulDiscountCodes', () => {
		const mockApiProps = {
			base_url: mockContentfulApiProps.base_url,
			space_id: mockContentfulApiProps.space_id,
			environment: mockContentfulApiProps.environment,
			delivery_access_token: mockContentfulApiProps.delivery_access_token
		};

		it('should return empty array on error', async () => {
			(global.fetch as any).mockRejectedValueOnce(new Error('API Error'));

			const result = await contentfulModule.getContentfulDiscountCodes({
				apiProps: mockContentfulApiProps as any,
				contentType: 'all'
			});

			expect(result).toEqual([]);
		});

		it('should handle missing response items', async () => {
			(global.fetch as any).mockResolvedValueOnce({
				ok: false,
				items: undefined
			});

			const result = await contentfulModule.getContentfulDiscountCodes({
				apiProps: mockContentfulApiProps as any,
				contentType: 'all'
			});

			expect(result).toEqual([]);
		});

		it('should fetch discount codes successfully', async () => {
			const mockResponse = {
				items: [
					{
						sys: { contentType: { sys: { id: 'discountCodes' } } },
						fields: {
							codeName: 'SUMMER2024',
							codeDescription: 'Summer discount',
							codeType: 'percentage',
							codeValue: '20'
						}
					}
				]
			};

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulDiscountCodes({
				apiProps: mockContentfulApiProps as any,
				contentType: 'discountCodes'
			});

			expect(Array.isArray(result)).toBe(true);
		});
	});

	describe('getContentfulReviewsSchema', () => {
		const mockApiProps = {
			base_url: mockContentfulApiProps.base_url,
			space_id: mockContentfulApiProps.space_id,
			environment: mockContentfulApiProps.environment,
			delivery_access_token: mockContentfulApiProps.delivery_access_token
		};

		it('should fetch reviews and convert to schema format', async () => {
			const mockResponse = {
				items: [
					{
						sys: {
							contentType: { sys: { id: 'reviews' } },
							createdAt: '2026-02-28T10:00:00.000Z'
						},
						fields: {
							description: '"Amazing product! Highly recommend."',
							reviewer: ' - John Doe'
						}
					}
				]
			};

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulReviewsSchema({
				apiProps: mockContentfulApiProps as any,
				itemName: 'Test Product',
				itemReviewed: {
					image: 'https://example.com/product.jpg',
					priceRange: '$$',
					telephone: '+1-555-0123',
					address: {
						'@type': 'PostalAddress',
						addressLocality: 'Denville',
					},
				},
				publisherName: 'Test Publisher'
			});

			expect(Array.isArray(result)).toBe(true);
			expect(result.length).toBe(1);
			expect(result[0].itemReviewed).toEqual(expect.objectContaining({
				image: 'https://example.com/product.jpg',
				priceRange: '$$',
				telephone: '+1-555-0123',
				address: {
					'@type': 'PostalAddress',
					addressLocality: 'Denville',
				},
			}));
		});

		it('references the canonical reviewed entity when an id is provided', async () => {
			const mockResponse = {
				items: [
					{
						sys: {
							contentType: { sys: { id: 'reviews' } },
							createdAt: '2026-02-28T10:00:00.000Z'
						},
						fields: {
							description: '"Great service!"',
							reviewer: ' - Jane Smith'
						}
					}
				]
			};

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulReviewsSchema({
				apiProps: mockContentfulApiProps as any,
				itemName: 'Epoxy Flooring Service',
				itemType: 'Service',
				itemReviewed: { '@id': 'https://www.palmetto-epoxy.com/#organization' },
			});

			expect(result[0].itemReviewed).toEqual({
				'@id': 'https://www.palmetto-epoxy.com/#organization',
			});
		});

		it('should convert review to Review schema type', async () => {
			const mockResponse = {
				items: [
					{
						sys: {
							contentType: { sys: { id: 'reviews' } },
							createdAt: '2026-02-28T10:00:00.000Z'
						},
						fields: {
							description: '"Great service!"',
							reviewer: ' - Jane Smith'
						}
					}
				]
			};

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulReviewsSchema({
				apiProps: mockContentfulApiProps as any,
				itemName: 'Test Service',
				itemType: 'Service',
				publisherName: 'Test Publisher'
			});

			expect(result[0]['@context']).toBe('https://schema.org/');
			expect(result[0]['@type']).toBe('Review');
			expect(result[0].itemReviewed['@type']).toBe('LocalBusiness');
		});

		it('should fallback unsupported review item types to LocalBusiness', async () => {
			const mockResponse = {
				items: [
					{
						sys: {
							contentType: { sys: { id: 'reviews' } },
							createdAt: '2026-02-28T10:00:00.000Z'
						},
						fields: {
							description: '"Awesome experience!"',
							reviewer: ' - Jane Doe'
						}
					}
				]
			};

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulReviewsSchema({
				apiProps: mockContentfulApiProps as any,
				itemName: 'Test Unknown',
				itemType: 'Recipe',
				publisherName: 'Test Publisher'
			});

			expect(result[0].itemReviewed['@type']).toBe('LocalBusiness');
		});

		it('should extract reviewer name from reviewer field', async () => {
			const mockResponse = {
				items: [
					{
						sys: {
							contentType: { sys: { id: 'reviews' } },
							createdAt: '2026-02-28T10:00:00.000Z'
						},
						fields: {
							description: '"Excellent!"',
							reviewer: ' - Alice Johnson'
						}
					}
				]
			};

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulReviewsSchema({
				apiProps: mockContentfulApiProps as any,
				itemName: 'Test Item',
				publisherName: 'Test Publisher'
			});

			expect(result[0].author.name).toBe('Alice Johnson');
		});

		it('should handle reviewer name without dash prefix', async () => {
			const mockResponse = {
				items: [
					{
						sys: {
							contentType: { sys: { id: 'reviews' } },
							createdAt: '2026-02-28T10:00:00.000Z'
						},
						fields: {
							description: '"Good product"',
							reviewer: 'Bob Wilson'
						}
					}
				]
			};

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulReviewsSchema({
				apiProps: mockContentfulApiProps as any,
				itemName: 'Test Item'
			});

			expect(result[0].author.name).toBe('Bob Wilson');
		});

		it('should remove quotes from review description', async () => {
			const mockResponse = {
				items: [
					{
						sys: {
							contentType: { sys: { id: 'reviews' } },
							createdAt: '2026-02-28T10:00:00.000Z'
						},
						fields: {
							description: '"This is a quoted review"',
							reviewer: ' - Test User'
						}
					}
				]
			};

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulReviewsSchema({
				apiProps: mockContentfulApiProps as any,
				itemName: 'Test Item'
			});

			expect(result[0].reviewBody).toBe('This is a quoted review');
		});

		it('should set default rating of 5 stars', async () => {
			const mockResponse = {
				items: [
					{
						sys: {
							contentType: { sys: { id: 'reviews' } },
							createdAt: '2026-02-28T10:00:00.000Z'
						},
						fields: {
							description: '"Good"',
							reviewer: ' - User'
						}
					}
				]
			};

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulReviewsSchema({
				apiProps: mockContentfulApiProps as any,
				itemName: 'Test Item'
			});

			expect(result[0].reviewRating.ratingValue).toBe('5');
			expect(result[0].reviewRating.bestRating).toBe('5');
			expect(result[0].reviewRating.worstRating).toBe('1');
		});

		it('should include publisher when provided', async () => {
			const mockResponse = {
				items: [
					{
						sys: {
							contentType: { sys: { id: 'reviews' } },
							createdAt: '2026-02-28T10:00:00.000Z'
						},
						fields: {
							description: '"Awesome"',
							reviewer: ' - Test'
						}
					}
				]
			};

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulReviewsSchema({
				apiProps: mockContentfulApiProps as any,
				itemName: 'Test Item',
				publisherName: 'Amazing Publisher'
			});

			expect(result[0].publisher['@type']).toBe('Organization');
			expect(result[0].publisher.name).toBe('Amazing Publisher');
		});

		it('should exclude publisher when not provided', async () => {
			const mockResponse = {
				items: [
					{
						sys: {
							contentType: { sys: { id: 'reviews' } },
							createdAt: '2026-02-28T10:00:00.000Z'
						},
						fields: {
							description: '"Nice"',
							reviewer: ' - Test'
						}
					}
				]
			};

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulReviewsSchema({
				apiProps: mockContentfulApiProps as any,
				itemName: 'Test Item'
			});

			expect(result[0].publisher).toBeUndefined();
		});

		it('should return empty array on error', async () => {
			(global.fetch as any).mockRejectedValueOnce(new Error('API Error'));

			const result = await contentfulModule.getContentfulReviewsSchema({
				apiProps: mockContentfulApiProps as any,
				itemName: 'Test Item'
			});

			expect(result).toEqual([]);
		});

		it('should return empty array when no items found', async () => {
			const mockResponse = {
				items: undefined
			};

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulReviewsSchema({
				apiProps: mockContentfulApiProps as any,
				itemName: 'Test Item'
			});

			expect(result).toEqual([]);
		});

		it('should use default LocalBusiness type when itemType not provided', async () => {
			const mockResponse = {
				items: [
					{
						sys: {
							contentType: { sys: { id: 'reviews' } },
							createdAt: '2026-02-28T10:00:00.000Z'
						},
						fields: {
							description: '"Review"',
							reviewer: ' - Test'
						}
					}
				]
			};

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulReviewsSchema({
				apiProps: mockContentfulApiProps as any,
				itemName: 'Test Item'
			});

			expect(result[0].itemReviewed['@type']).toBe('LocalBusiness');
		});

		it('should generate review name from first sentence of review body', async () => {
			const mockResponse = {
				items: [
					{
						sys: {
							contentType: { sys: { id: 'reviews' } },
							createdAt: '2026-02-28T10:00:00.000Z'
						},
						fields: {
							description: '"This is the first sentence. This is the second sentence."',
							reviewer: ' - Test'
						}
					}
				]
			};

			(global.fetch as any).mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse
			});

			const result = await contentfulModule.getContentfulReviewsSchema({
				apiProps: mockContentfulApiProps as any,
				itemName: 'Test Item'
			});

			expect(result[0].name).toBe('This is the first sentence');
		});
	});
});
