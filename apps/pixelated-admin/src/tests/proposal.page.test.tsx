import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, waitFor } from '@testing-library/react';

const sampleProposal = {
	proposalType: 'Web Site Build',
	date: '2025-01-01',
	companyName: 'Client Co',
	companyContact: 'Owner',
	address: { streetAddress: '1 St', addressLocality: 'Town', addressRegion: 'ST', postalCode: '12345' },
	phone: '555',
	goal: ['g1'],
	deliverables: ['d1'],
	features: [{ feature: 'f1', description: ['desc'] }],
	milestones: [{ date: '2025-02-01', milestone: 'Start' }],
	paymentTotal: { amount: 1000, isDiscounted: false, description: ['desc'] },
};

let activeProposal = sampleProposal;

vi.mock('@pixelated-tech/components', async () => {
	const actual = await vi.importActual<typeof import('@pixelated-tech/components')>('@pixelated-tech/components');
	return {
		__esModule: true,
		...actual,
	};
});

vi.mock('@pixelated-tech/components/adminclient', () => ({
	useAdminFileData: () => ({ files: ['sample-proposal.json'], selectedFile: 'sample-proposal.json', setSelectedFile: vi.fn(), data: activeProposal, loading: false, error: null }),
}));

describe('Proposal page', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		activeProposal = sampleProposal;
	});

	it('renders and displays proposal fields', async () => {
		const { default: Page } = await import('../../src/app/(pages)/proposal/proposal-template');
		const { container } = render(<Page files={['sample-proposal.json']} />);
		await waitFor(() => expect(container.querySelector('#title-section')).toBeTruthy());
		expect(container).toHaveTextContent('Proposal - Web Site Build');
		expect(container).toHaveTextContent('Client Co');
		expect(container).toHaveTextContent('$1,000');
		expect(container).toHaveTextContent('Initial Deposit: 25% due upon signing.');
	});

	it('renders custom website payment schedule details and shared terms', async () => {
		activeProposal = {
			...sampleProposal,
			paymentSchedule: {
				paymentScheduleType: 'custom',
				paymentScheduleDetails: ['No initial deposit required.', 'Full payment due upon delivery.'],
			},
		};
		const { default: Page } = await import('../../src/app/(pages)/proposal/proposal-template');
		const { container } = render(<Page files={['sample-proposal.json']} />);

		await waitFor(() => expect(container.querySelector('#proposal-payment-section')).toBeTruthy());
		expect(container).toHaveTextContent('No initial deposit required.');
		expect(container).toHaveTextContent('Full payment due upon delivery.');
		expect(container).not.toHaveTextContent('Initial Deposit: 25% due upon signing.');
		expect(container).toHaveTextContent('Invoices for Web Site Build will be issued upon completion for services rendered.');
		expect(container).toHaveTextContent('Payment is due within 5 business days of the receipt of invoice.');
	});

	it('renders the original amount when a proposal is discounted', async () => {
		activeProposal = {
			...sampleProposal,
			paymentTotal: { amount: 800, originalAmount: 1000, isDiscounted: true, description: ['desc'] },
		};
		const { default: Page } = await import('../../src/app/(pages)/proposal/proposal-template');
		const { container } = render(<Page files={['sample-proposal.json']} />);

		await waitFor(() => expect(container.querySelector('#proposal-payment-section')).toBeTruthy());
		expect(container).toHaveTextContent('$800 (Discounted from $1,000; save $200)');
	});

	it('renders the discounted label without an original amount', async () => {
		activeProposal = {
			...sampleProposal,
			paymentTotal: { amount: 800, isDiscounted: true, description: ['desc'] },
		};
		const { default: Page } = await import('../../src/app/(pages)/proposal/proposal-template');
		const { container } = render(<Page files={['sample-proposal.json']} />);

		await waitFor(() => expect(container.querySelector('#proposal-payment-section')).toBeTruthy());
		expect(container).toHaveTextContent('$800 (Discounted)');
		expect(container).not.toHaveTextContent('originalAmount');
	});

	it('does not render discount text when a proposal is not discounted', async () => {
		const { default: Page } = await import('../../src/app/(pages)/proposal/proposal-template');
		const { container } = render(<Page files={['sample-proposal.json']} />);

		await waitFor(() => expect(container.querySelector('#proposal-payment-section')).toBeTruthy());
		expect(container).not.toHaveTextContent('Discounted');
	});
});
