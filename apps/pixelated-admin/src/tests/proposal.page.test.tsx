import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, waitFor } from '@testing-library/react';

type TestPaymentFee = {
	type: string;
	amount: number;
	amountNote?: string;
	isDiscounted: boolean;
	originalAmount?: number;
	description: string[];
};

type TestProposal = {
	proposalTitle: string;
	proposalTypes: string[];
	date: string;
	companyName: string;
	companyContact: string;
	address: { streetAddress: string; addressLocality: string; addressRegion: string; postalCode: string };
	phone: string;
	goal: string[];
	deliverables: string[];
	features: { feature: string; description: string[] }[];
	milestones: { date: string; milestone: string }[];
	paymentFees: TestPaymentFee[];
	paymentSchedule?: {
		paymentScheduleType: 'milestone' | 'custom';
		paymentScheduleDetails?: string[];
	};
};

const sampleProposal: TestProposal = {
	proposalTitle: 'Website Build Proposal',
	proposalTypes: ['Build'],
	date: '2025-01-01',
	companyName: 'Client Co',
	companyContact: 'Owner',
	address: { streetAddress: '1 St', addressLocality: 'Town', addressRegion: 'ST', postalCode: '12345' },
	phone: '555',
	goal: ['g1'],
	deliverables: ['d1'],
	features: [{ feature: 'f1', description: ['desc'] }],
	milestones: [{ date: '2025-02-01', milestone: 'Start' }],
	paymentFees: [{ type: 'Build', amount: 1000, amountNote: 'One-time', isDiscounted: false, description: ['desc'] }],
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
		expect(container).toHaveTextContent('Proposal - Website Build Proposal');
		expect(container).toHaveTextContent('Client Co');
		expect(container).toHaveTextContent('$1,000');
		expect(container).toHaveTextContent('Initial Deposit: 25% due upon signing.');
	});

	it('renders custom payment schedule details and shared terms', async () => {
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
		expect(container).toHaveTextContent('Payment is due according to the billing terms listed for each fee.');
		expect(container).toHaveTextContent('Payment is due within 5 business days of the receipt of invoice.');
	});

	it('renders the original amount when a proposal is discounted', async () => {
		activeProposal = {
			...sampleProposal,
			paymentFees: [{ type: 'Build', amount: 800, amountNote: 'One-time', originalAmount: 1000, isDiscounted: true, description: ['desc'] }],
		};
		const { default: Page } = await import('../../src/app/(pages)/proposal/proposal-template');
		const { container } = render(<Page files={['sample-proposal.json']} />);

		await waitFor(() => expect(container.querySelector('#proposal-payment-section')).toBeTruthy());
		expect(container).toHaveTextContent('$800 (One-time) (Discounted from $1,000; save $200)');
	});

	it('renders the discounted label without an original amount', async () => {
		activeProposal = {
			...sampleProposal,
			paymentFees: [{ type: 'Build', amount: 800, amountNote: 'One-time', isDiscounted: true, description: ['desc'] }],
		};
		const { default: Page } = await import('../../src/app/(pages)/proposal/proposal-template');
		const { container } = render(<Page files={['sample-proposal.json']} />);

		await waitFor(() => expect(container.querySelector('#proposal-payment-section')).toBeTruthy());
		expect(container).toHaveTextContent('$800 (One-time) (Discounted)');
		expect(container).not.toHaveTextContent('originalAmount');
	});

	it('does not render discount text when a proposal is not discounted', async () => {
		const { default: Page } = await import('../../src/app/(pages)/proposal/proposal-template');
		const { container } = render(<Page files={['sample-proposal.json']} />);

		await waitFor(() => expect(container.querySelector('#proposal-payment-section')).toBeTruthy());
		expect(container).not.toHaveTextContent('Discounted');
	});

	it('renders multiple payment fees independently', async () => {
		activeProposal = {
			...sampleProposal,
			proposalTitle: 'Combined Proposal',
			proposalTypes: ['Build', 'Maintenance'],
			paymentFees: [
				{ type: 'Build', amount: 500, amountNote: 'One-time', isDiscounted: false, description: ['Build description'] },
				{ type: 'Maintenance', amount: 200, amountNote: 'Monthly', isDiscounted: false, description: ['Maintenance description'] },
				{ type: 'Other', amount: 300, amountNote: 'Client-paid monthly budget', isDiscounted: false, description: ['Other description'] },
			],
		};
		const { default: Page } = await import('../../src/app/(pages)/proposal/proposal-template');
		const { container } = render(<Page files={['sample-proposal.json']} />);

		await waitFor(() => expect(container.querySelector('#proposal-payment-section')).toBeTruthy());
		expect(container).toHaveTextContent('Build: $500 (One-time)');
		expect(container).toHaveTextContent('Maintenance: $200 (Monthly)');
		expect(container).toHaveTextContent('Other: $300 (Client-paid monthly budget)');
	});

	it('renders custom payment schedule details for non-build proposals', async () => {
		activeProposal = {
			...sampleProposal,
			proposalTitle: 'Maintenance Proposal',
			proposalTypes: ['Maintenance'],
			paymentFees: [{ type: 'Maintenance', amount: 200, amountNote: 'Monthly', isDiscounted: false, description: ['desc'] }],
			paymentSchedule: {
				paymentScheduleType: 'custom',
				paymentScheduleDetails: ['Maintenance payment is due monthly.'],
			},
		};
		const { default: Page } = await import('../../src/app/(pages)/proposal/proposal-template');
		const { container } = render(<Page files={['sample-proposal.json']} />);

		await waitFor(() => expect(container.querySelector('#proposal-payment-section')).toBeTruthy());
		expect(container).toHaveTextContent('Maintenance payment is due monthly.');
		expect(container).not.toHaveTextContent('Initial Deposit: 25% due upon signing.');
	});
});
