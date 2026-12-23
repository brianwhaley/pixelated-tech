import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

const sampleAssessment = {
	companyName: 'Example Corp',
	companyContact: 'Jane Doe',
	date: '2024-01-01T00:00:00.000Z',
	email: 'jane@example.com',
	phone: '555-555-5555',
	address: {
		streetAddress: '123 Main St',
		addressLocality: 'Anytown',
		addressRegion: 'CA',
		postalCode: '12345',
		addressCountry: 'USA',
	},
	primaryAudience: ['Small businesses'],
	secondaryAudience: ['Enterprise clients'],
	marketOverview: ['We operate in a competitive local market.'],
	currentSocialMedia: ['Twitter'],
	currentAdvertisingPartners: ['Google Ads'],
	currentEarnedMedia: ['Local press'],
	similarCompanyNames: [
		{ name: 'Example Corporation', url: 'https://examplecorp.com', summary: 'Similar brand' },
	],
	competitors: [
		{ name: 'Competitor One', urls: ['https://competitor.one'], summary: 'Strong local presence' },
	],
	currentState: ['State 1'],
	nextSteps: ['Next step 1'],
	aboutPixelated: ['About pixelated'],
	visualDesign: { primary: '#000000', secondary: '#ffffff', tertiary: '#333333', accent1: '#ff0000', accent2: '#00ff00', accent3: '#0000ff', headerFont: { name: 'Inter', url: 'https://fonts.googleapis.com/css2?family=Inter' }, bodyFont: 'Arial' },
	websiteDomain: {},
	informationArchitecture: [{ route: '/home', title: 'Home', notes: ['Home note'] }],
	blogRoute: { enabled: false, route: '/blog' },
	proposedSocialMediaAccounts: ['https://twitter.com/example'],
	differentiation: ['Differentiation'],
	currentBusinessPlan: ['Business plan'],
	keywords: ['keyword1', 'keyword2'],
	logo: [{ url: '/logo.png', altText: 'Company logo' }],
};

let mockUseAdminFileDataResult: any = null;

vi.mock('@pixelated-tech/components', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@pixelated-tech/components')>();
	return {
		__esModule: true,
		...actual,
		PageSection: ({ children }: any) => <div>{children}</div>,
		generateGoogleFontsUrl: (fonts: string[]) => `https://fonts.googleapis.com/css2?family=${fonts[0]}`,
		contrastyColor: () => '#ffffff',
	};
});

vi.mock('@pixelated-tech/components/adminclient', () => ({
	useAdminFileData: () => mockUseAdminFileDataResult,
}));

describe('Assessment page', () => {
	beforeEach(() => {
		vi.resetModules();
	});

	it('renders assessment content when manifest and assessment data are available', async () => {
		mockUseAdminFileDataResult = { files: ['assessment.json'], selectedFile: 'assessment.json', setSelectedFile: vi.fn(), data: sampleAssessment, loading: false, error: null };
		const Page = (await import('@/app/(pages)/assessment/assessment-template')).default;
		render(<Page files={['assessment.json']} />);

		await waitFor(() => expect(screen.getByText('Assessment')).toBeTruthy());
		expect(screen.getByText('FOR: Example Corp')).toBeTruthy();
		expect(screen.getByText('Some Local Competitors')).toBeTruthy();
		expect(screen.getByText('No current website domain provided.')).toBeTruthy();
		expect(screen.getByTestId('header-font-sample')).toHaveStyle({ fontFamily: 'Inter' });
		expect(screen.getByTestId('body-font-sample')).toHaveStyle({ fontFamily: 'Arial' });
		expect(document.querySelectorAll('link[rel="stylesheet"]')).toHaveLength(2);
		expect(document.querySelector('link[href*="Inter"]')).toBeTruthy();
		expect(document.querySelector('link[href*="Arial"]')).toBeTruthy();
	});

	it('renders an error message when the manifest fails to load', async () => {
		mockUseAdminFileDataResult = { files: [], selectedFile: null, setSelectedFile: vi.fn(), data: null, loading: false, error: 'Failed to load' };
		const Page = (await import('@/app/(pages)/assessment/assessment-template')).default;
		render(<Page files={[]} />);

		await waitFor(() => expect(screen.getByText('Error loading assessment files: Failed to load')).toBeTruthy());
	});

	it('renders fallback sections for sparse assessment data', async () => {
		mockUseAdminFileDataResult = {
			files: ['sparse.json', 'other.json'],
			selectedFile: 'sparse.json',
			setSelectedFile: vi.fn(),
			loading: false,
			error: null,
			data: {
				...sampleAssessment,
				phone: undefined,
				primaryAudience: [], secondaryAudience: [], marketOverview: '', currentSocialMedia: [], currentAdvertisingPartners: [], currentEarnedMedia: [],
				similarCompanyNames: [], competitors: [], existingSite: undefined, references: [], currentBusinessPlan: [], nextSteps: [],
				logo: [{ url: '', altText: '' }], websiteDomain: {}, informationArchitecture: [], proposedSocialMediaAccounts: [], differentiation: [], keywords: [],
				visualDesign: { ...sampleAssessment.visualDesign, headerFont: '"Arial", sans-serif', bodyFont: 'Arial' },
			} as any,
		};
		const Page = (await import('@/app/(pages)/assessment/assessment-template')).default;
		render(<Page files={['sparse.json', 'other.json']} />);
		fireEvent.change(screen.getByRole('combobox'), { target: { value: 'other.json' } });
		expect(screen.getByText('No existing site information available.')).toBeTruthy();
		expect(screen.getByText('No references available.')).toBeTruthy();
		expect(screen.getByText('No current logo provided.')).toBeTruthy();
	});
});
