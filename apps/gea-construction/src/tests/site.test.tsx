/* import path from 'node:path'; */
/* import { fileURLToPath } from 'node:url'; */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { runCommonPageCoverage, runCommonElementCoverage, /* runCommonBlogPageCoverage, */ runCommonServiceRouteCoverage, runPageSmokeTests } from '../../../../shared/test-utils/index.test-utils';
import { config as pixelatedConfig, /* createPageComponentMocks, */ /* mockState, */ resetMockState, resetFileDataState, setContentfulEntriesResponse, setContentfulImagesResponse, setFileDataState, setPixelatedConfigOverride } from '@/tests/page-mocks';
import { headers } from 'next/headers';
import * as serverComponents from '@pixelated-tech/components/server';

pixelatedConfig.siteInfo.url = 'https://example.com';
import Header from '@/app/elements/header';
import Nav from '@/app/elements/nav';
import Footer from '@/app/elements/footer';
import LayoutClient from '@/app/elements/layout-client';
import NotFound from '@/app/not-found';
import RootLayout from '@/app/layout';
import Home from '@/app/(pages)/(home)/page';
import BlogCalendarPage from '@/app/(pages)/blogcalendar/page';
import ProjectsPage from '@/app/(pages)/projects/page';
/* import BlogPage from '@/app/(pages)/blog/page'; */
/* import PodcastPage from '@/app/(pages)/podcast/page'; */
import ServiceAreasPage from '@/app/(pages)/service-areas/page';
import ServiceAreaDetailPage from '@/app/(pages)/service-areas/[serviceArea]/page';
import ServicesPage from '@/app/(pages)/services/page';
import ServiceDetailPage from '@/app/(pages)/services/[service]/page';
import TermsPage from '@/app/(pages)/terms/page';
import { proxy } from '@/proxy';
import { GET as humansGET } from '@/app/humans.txt/route';
import { GET as securityGET } from '@/app/security.txt/route';
import { GET as healthGET } from '@/app/health/route';

const getFirstSlug = (items: any[] | undefined) => {
	if (!Array.isArray(items) || items.length === 0) {
		return '';
	}
	return String(items[0]?.slug ?? items[0]?.name ?? '')
		.trim()
		.toLowerCase()
		.replace(/\s+/g, '-');
};

const initialServiceAreaSlug = getFirstSlug(pixelatedConfig.siteInfo?.serviceAreas);
const initialServiceSlug = getFirstSlug(pixelatedConfig.siteInfo?.services);

const routeParams = {
	serviceArea: initialServiceAreaSlug,
	service: initialServiceSlug,
};

vi.mock('next/navigation', () => ({
	useParams: () => routeParams,
	useSearchParams: () => new URLSearchParams(''),
	usePathname: () => '/',
}));


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appRoot = path.resolve(__dirname, '..', '..');

describe('Pixelated Template site coverage', () => {
	beforeEach(() => {
		vi.spyOn(serverComponents, 'getFullPixelatedConfig').mockReturnValue(pixelatedConfig);
		resetMockState();
		setPixelatedConfigOverride(pixelatedConfig);
		routeParams.serviceArea = initialServiceAreaSlug;
		routeParams.service = initialServiceSlug;
	});

	afterEach(() => {
		resetMockState();
		resetFileDataState();
		setPixelatedConfigOverride(undefined);
	});

	runCommonPageCoverage({
		appRoot,
		ignoredPageTypes: ['updates', 'podcast'],
		routeOverrides: {
			partners: 'realtor-partner-program',
		},
	});

	runCommonElementCoverage({
		Header,
		Nav,
		Footer,
		LayoutClient,
		NotFoundElement: NotFound,
		RootLayout,
		proxy,
		humansGET,
		securityGET,
		healthGET,
		config: pixelatedConfig,
		setPixelatedConfigOverride,
		headersModule: { headers },
		render,
		screen,
		createElement: React.createElement,
		navAssertion: () => {
			expect(screen.getByTestId('menu-simple')).not.toBeNull();
		},
		headerAssertion: () => {
			expect(screen.getByTestId('smart-image')).not.toBeNull();
		},
		footerAssertion: () => {
			// footer may be rendered in fragments; ensure footer text node or element exists
			expect(document.querySelector('.footer-text') || screen.queryByText(/All rights reserved/i)).not.toBeNull();
		},
		notFoundAssertion: () => {
			expect(screen.getByTestId('four-oh-four')).not.toBeNull();
		},
	});

	/*
	runCommonMarkdownPageCoverage({
		pages: [
			{
				name: 'Blog Calendar',
				Component: BlogCalendarPage,
				markdownTestId: 'markdown',
				loadingText: 'Loading...',
				errorText: 'Error: File not found',
			},
			{
				name: 'Updates',
				Component: UpdatesPage,
				markdownTestId: 'markdown',
				loadingText: 'Loading...',
				errorText: 'Error: File not found',
			},
		],
		render,
		screen,
		waitFor,
		setFileDataState,
		resetFileDataState,
	});

	runCommonPodcastPageCoverage({
		Component: PodcastPage,
		render,
		screen,
		waitFor,
		mockState,
		resetMockState,
	});
	*/

	runCommonServiceRouteCoverage({
		routeParams,
		ServiceAreasPage,
		ServiceAreaDetailPage,
		ServiceDetailPage,
		render,
		screen,
		waitFor,
		setPixelatedConfigOverride,
		serviceAreaNotFoundText: 'Service area not found. Please return to the service areas list and choose another region.',
		serviceNotFoundText: 'Service not found. Please return to the services list and choose another option.',
		initialServiceAreaSlug,
		initialServiceSlug,
	});

	runPageSmokeTests([
		{
			name: 'Home',
			Component: Home,
			assertion: async () => {
				expect(screen.getByText(/Welcome to GEA Construction/i)).not.toBeNull();
			},
		},
		{
			name: 'Services',
			Component: ServicesPage,
			assertion: async () => {
				expect(screen.getByTestId('page-title-header')).not.toBeNull();
				expect(screen.getByText(/GEA Construction Services/)).not.toBeNull();
			},
		},
		{
			name: 'Terms',
			Component: TermsPage,
			assertion: async () => {
				setPixelatedConfigOverride(null);
				render(<TermsPage />);
				expect(screen.getByText(/Address not available/i)).not.toBeNull();
				expect(screen.getByText(/State not available/i)).not.toBeNull();
			},
		},
	]);

	it('renders Header fallback when config is unavailable', () => {
		setPixelatedConfigOverride(null);
		render(<Header />);
		expect(screen.getByTestId('smart-image')).not.toBeNull();
	});

	it('requests Contentful video metadata when Contentful integration is configured', async () => {
		const mockAsset = {
			sys: { id: '1TrFikTTfPiUfKYr65AfxK', createdAt: '2025-01-01T00:00:00Z' },
			fields: {
				title: 'GEA Hero',
				description: 'A hero video',
				file: {
					url: '//videos.ctfassets.net/6ewno74sai9a/1TrFikTTfPiUfKYr65AfxK/2020008_Darwin_Nt_1280x720.mp4',
					details: { duration: 120 }
				}
			}
		};

		const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
			ok: true,
			json: async () => mockAsset,
		} as any);

		const contentfulBaseUrl = 'base_url';
		const contentfulSpaceId = 'space_id';
		const contentfulEnvironment = 'environment';
		const contentfulDeliveryAccessToken = 'delivery_access_token';

		setPixelatedConfigOverride({
			...pixelatedConfig,
			integrations: {
				...pixelatedConfig.integrations,
				contentful: {
					[contentfulBaseUrl]: 'https://cdn.contentful.com',
					[contentfulSpaceId]: 'space-id',
					[contentfulEnvironment]: 'master',
					[contentfulDeliveryAccessToken]: 'token',
				},
			},
		});

		render(<Header />);
		await waitFor(() => {
			expect(fetchSpy).toHaveBeenCalled();
			expect(screen.getByTestId('hero')).not.toHaveAttribute('poster', expect.stringContaining('.mp4'));
		});

		const hero = screen.getByTestId('hero');
		expect(hero).toHaveAttribute('description', 'A hero video');
		expect(hero).toHaveAttribute('duration', '120');
		expect(hero).toHaveAttribute('uploaddate', '2025-01-01T00:00:00Z');
	});

	it('renders Footer fallback when config is unavailable', async () => {
		setPixelatedConfigOverride(null);
		render(await Footer());
		expect(document.querySelector('.footer-text') || screen.queryByText(/All rights reserved/i)).not.toBeNull();
		expect(screen.getByText(/GEA Construction/)).not.toBeNull();
	});

	it('proxies request headers with fallback origin when nextUrl.origin is unavailable', () => {
		const result = proxy({
			nextUrl: { pathname: '/test', search: '?a=1', origin: undefined, href: 'https://example.com/test?a=1' },
			headers: new Headers({}),
			url: 'https://example.com/test?a=1',
		} as any) as any;
		expect(result.request.headers.get('x-origin')).toBe('https://example.com');
	});

	it('proxies request headers with fallback url when nextUrl.href is unavailable', () => {
		const result = proxy({
			nextUrl: { pathname: '/test', search: '?a=1', origin: 'https://example.com', href: undefined },
			headers: new Headers({}),
			url: 'https://example.com/test?a=1',
		} as any) as any;
		expect(result.request.headers.get('x-url')).toBe('https://example.com/test?a=1');
	});

	it('renders Services page fallback when config is unavailable', () => {
		setPixelatedConfigOverride(null);
		render(<ServicesPage />);
		expect(screen.getByText(/GEA Construction provides a full suite/i)).not.toBeNull();
	});

	it('renders Service Areas page fallback when config is unavailable', () => {
		setPixelatedConfigOverride(null);
		render(<ServiceAreasPage />);
		expect(screen.getByTestId('page-title-header')).not.toBeNull();
		expect(screen.getByText(/This site serves targeted geographic areas/i)).not.toBeNull();
	});

	it('renders Blog Calendar page with calendar data', () => {
		setFileDataState({ data: { blogCalendar: [{ title: 'Test Calendar Entry' }] } as any, loading: false, error: null });
		render(<BlogCalendarPage />);
		expect(screen.getByTestId('list-items')).toHaveTextContent('1');
	});

	it('renders Blog Calendar page with an empty data fallback', () => {
		setFileDataState({ data: null, loading: false, error: null });
		render(<BlogCalendarPage />);
		expect(screen.getByTestId('list-items')).toHaveTextContent('0');
	});

	it('renders Blog Calendar page while loading or when data fails', () => {
		setFileDataState({ data: null, loading: true, error: null });
		render(<BlogCalendarPage />);
		expect(screen.getByTestId('list-items')).toHaveTextContent('0');

		setFileDataState({ data: null, loading: false, error: 'File not found' });
		render(<BlogCalendarPage />);
		expect(screen.getAllByTestId('list-items')).toHaveLength(2);
	});

	describe('GEA Construction projects page', () => {
		const projectsContentType = '7eOfbgd5Yj8L0YGGZwoVVc';

		it('uses the configured project content type rather than a hardcoded ID', async () => {
			vi.mocked(serverComponents.getFullPixelatedConfig).mockReturnValue({
				...pixelatedConfig,
				integrations: {
					...pixelatedConfig.integrations,
					contentful: { ...pixelatedConfig.integrations.contentful, projectsContentType: 'configured-projects' },
				},
			});
			setContentfulEntriesResponse({
				items: [
					{ sys: { contentType: { sys: { id: 'configured-projects' } } }, fields: { title: 'Configured project', description: '', images: [] } },
					{ sys: { contentType: { sys: { id: projectsContentType } } }, fields: { title: 'Old type', description: '', images: [] } },
				],
			});
			render(await ProjectsPage());
			expect(screen.getByTestId('projects-client')).toHaveTextContent('1');
		});

		it.each([undefined, '', '   '])('reports a missing project content type (%s)', async (projectsContentType) => {
			vi.mocked(serverComponents.getFullPixelatedConfig).mockReturnValue({
				...pixelatedConfig,
				integrations: {
					...pixelatedConfig.integrations,
					contentful: { ...pixelatedConfig.integrations.contentful, projectsContentType },
				},
			});
			await expect(ProjectsPage()).rejects.toThrow('Contentful projectsContentType is missing');
		});

		it('renders matching project entries and image data through ProjectsClient', async () => {
			setContentfulEntriesResponse({
				items: [
					{
						sys: { contentType: { sys: { id: projectsContentType } } },
						fields: {
							title: '10 Project',
							description: 'Tenth project',
							images: [{ sys: { id: 'project-image' } }],
						},
					},
					{
						sys: { contentType: { sys: { id: 'other-type' } } },
						fields: {
							title: 'Ignored Project',
							description: 'Ignored project',
							images: [],
						},
					},
				],
				includes: { Asset: [{ sys: { id: 'project-image' } }] },
			});
			setContentfulImagesResponse([{ image: '/images/project.jpg', imageAlt: 'Project image' }]);

			const pageElement = await ProjectsPage();
			render(pageElement);

			expect(screen.getByTestId('page-title-header')).toHaveTextContent('GEA Construction Projects');
			expect(screen.getByTestId('projects-client')).toHaveTextContent('1');
		});

		it('sorts numeric and alphabetic project titles while handling empty images', async () => {
			setContentfulEntriesResponse({
				items: [
					{
						sys: { contentType: { sys: { id: projectsContentType } } },
						fields: { title: '2 Project', description: 'Second project', images: [] },
					},
					{
						sys: { contentType: { sys: { id: projectsContentType } } },
						fields: { title: '10 Project', description: 'Tenth project', images: [] },
					},
					{
						sys: { contentType: { sys: { id: projectsContentType } } },
						fields: { title: 'Apple Project', description: 'Apple project', images: [] },
					},
					{
						sys: { contentType: { sys: { id: projectsContentType } } },
						fields: { title: 'Banana Project', description: 'Banana project', images: [] },
					},
				],
				includes: { Asset: [] },
			});
			setContentfulImagesResponse([]);

			const pageElement = await ProjectsPage();
			render(pageElement);

			expect(screen.getByTestId('projects-client')).toHaveTextContent('4');
		});
	});


	/*
	describe('Pixelated Template explicit branch coverage', () => {
		it('renders Blog Calendar loading state', async () => {
			setFileDataState({ data: null, loading: true, error: null });
			render(<BlogCalendarPage />);
			expect(await screen.findByText(/Loading\.\.\./i)).toBeTruthy();
		});

		it('renders Blog Calendar error state', async () => {
			setFileDataState({ data: null, loading: false, error: 'File not found' });
			render(<BlogCalendarPage />);
			expect(await screen.findByText(/Error: File not found/i)).toBeTruthy();
		});

		it('renders Updates loading state', async () => {
			setFileDataState({ data: null, loading: true, error: null });
			render(<UpdatesPage />);
			expect(await screen.findByText(/Loading\.\.\./i)).toBeTruthy();
		});

		it('renders Updates error state', async () => {
			setFileDataState({ data: null, loading: false, error: 'File not found' });
			render(<UpdatesPage />);
			expect(await screen.findByText(/Error: File not found/i)).toBeTruthy();
		});

		it('renders Service Area detail not found branch', () => {
			routeParams.serviceArea = 'unknown-area';
			render(<ServiceAreaDetailPage />);
			expect(screen.getByText(/Service area not found\./i)).toBeTruthy();
		});

		it('renders Service detail not found branch', () => {
			routeParams.service = 'unknown-service';
			render(<ServiceDetailPage />);
			expect(screen.getByText(/Service not found\./i)).toBeTruthy();
		});
	});
	*/
});
