import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, runPageSmokeTests, screen } from '../../../../shared/test-utils/index.test-utils';
import * as PixelatedComponents from '@pixelated-tech/components';
import SunCityWestOffer from '@/app/(campaigns)/sun-city-west-offer/page';

vi.mock('@/app/elements/calloutlibrary', () => ({
	PageTitle: ({ title }: { title: string }) => <div data-testid="page-title">{title}</div>,
}));

describe('Sun City West offer page', () => {
	afterEach(() => {
		vi.restoreAllMocks();
		delete (window as Window & { fbq?: unknown }).fbq;
	});

	runPageSmokeTests([
		{
			name: 'Sun City West offer',
			Component: SunCityWestOffer,
			assertion: () => {
				expect(screen.getByTestId('page-title').textContent).toBe('Sun City West Exclusive');
			},
		},
	]);

	it('renders the offer content and contact form composition', () => {
		render(<SunCityWestOffer />);

		expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('10% Off Garage Makeovers');
		expect(screen.getByText(/Book by Dec 31/i)).toBeInTheDocument();
		expect(screen.getByRole('heading', { name: 'Time for a Garage Makeover?' })).toBeInTheDocument();
		expect(screen.getByRole('heading', { name: 'Why Sun City West Homeowners Choose Us:' })).toBeInTheDocument();
		expect(screen.getByRole('heading', { name: 'Ready to transform your space?' })).toBeInTheDocument();
		expect(screen.getByText('Contact Us For a Free Quote', { exact: true })).toBeInTheDocument();
		expect(screen.getByText(/Call or text at \(516\) 510-8186/)).toBeInTheDocument();
		expect(screen.getByTestId('form-engine')).toBeInTheDocument();
		expect(screen.getByRole('list').querySelectorAll('li')).toHaveLength(5);
	});

	it('passes the contact form data and tracks successful submissions', () => {
		const attributionData = { fbp: 'fb.1.123', fbc: 'fb.2.456' };
		const getAttributionData = vi
			.spyOn(PixelatedComponents, 'getFacebookAttributionData')
			.mockReturnValue(attributionData);
		const fbq = vi.fn();
		(window as Window & { fbq?: (...args: unknown[]) => void }).fbq = fbq;

		let formProps: { formData?: unknown; onSuccess?: () => void } | undefined;
		const formEngine = vi.spyOn(PixelatedComponents, 'FormEngine').mockImplementation((props: any) => {
			formProps = props;
			return <form data-testid="tracked-form" onSubmit={(event) => {
				event.preventDefault();
				props.onSuccess?.();
			}} />;
		});

		render(<SunCityWestOffer />);
		fireEvent.submit(screen.getByTestId('tracked-form'));

		expect(formEngine).toHaveBeenCalledOnce();
		expect(formProps?.formData).toBeDefined();
		expect(getAttributionData).toHaveBeenCalledOnce();
		expect(fbq).toHaveBeenNthCalledWith(1, 'trackCustom', 'ContactSubmit', attributionData);
		expect(fbq).toHaveBeenNthCalledWith(2, 'track', 'Lead', attributionData);
	});

	it('does not throw when Facebook tracking is unavailable', () => {
		const formEngine = vi.spyOn(PixelatedComponents, 'FormEngine').mockImplementation((props: any) => (
			<button type="button" data-testid="untracked-submit" onClick={() => props.onSuccess?.()}>
				Submit
			</button>
		));

		render(<SunCityWestOffer />);
		expect(() => fireEvent.click(screen.getByTestId('untracked-submit'))).not.toThrow();
		expect(formEngine).toHaveBeenCalledOnce();
	});
});
