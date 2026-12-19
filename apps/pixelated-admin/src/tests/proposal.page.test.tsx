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
	features: { type: string; feature: string; description: string[] }[];
	milestones: { type: string; date: string; milestone: string }[];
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
	features: [{ type: 'Build', feature: 'f1', description: ['desc'] }],
	milestones: [{ type: 'Build', date: '2025-02-01', milestone: 'Start' }],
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

	it('groups features in payment fee order while preserving feature order within each group', async () => {
		activeProposal = {
			...sampleProposal,
			proposalTypes: ['Build', 'Maintenance'],
			features: [
				{ type: 'Maintenance', feature: 'Maintenance feature', description: ['maintenance'] },
				{ type: 'Build', feature: 'First build feature', description: ['build 1'] },
				{ type: 'Build', feature: 'Second build feature', description: ['build 2'] },
			],
			paymentFees: [
				{ type: 'Build', amount: 500, amountNote: 'One-time', isDiscounted: false, description: ['Build description'] },
				{ type: 'Maintenance', amount: 200, amountNote: 'Monthly', isDiscounted: false, description: ['Maintenance description'] },
			],
		};
		const { default: Page } = await import('../../src/app/(pages)/proposal/proposal-template');
		const { container } = render(<Page files={['sample-proposal.json']} />);

		await waitFor(() => expect(container.querySelector('#proposal-deliverables-section')).toBeTruthy());
		const tables = Array.from(container.querySelectorAll('#proposal-deliverables-section table'));
		expect(tables).toHaveLength(2);
		expect(Array.from(container.querySelectorAll('#proposal-deliverables-section h4')).map((heading) => heading.textContent))
			.toEqual(['Build Features', 'Maintenance Features']);
		expect(tables.map((table) => Array.from(table.querySelectorAll('thead th')).map((heading) => heading.textContent)))
			.toEqual([['Feature', 'Description'], ['Feature', 'Description']]);
		const featureSections = Array.from(container.querySelectorAll('#proposal-deliverables-section h4'))
			.map((heading) => heading.parentElement);
		expect(featureSections[0]).not.toHaveTextContent('The GROWTH Package includes all features');
		expect(featureSections[1]).toHaveTextContent('The GROWTH Package includes all features from the ESSENTIAL and GROWTH features.');
		const rows = tables.flatMap((table) => Array.from(table.querySelectorAll('tbody tr')))
			.map((row) => row.textContent?.trim());
		expect(rows).toEqual([
			'First build featurebuild 1',
			'Second build featurebuild 2',
			'Maintenance featuremaintenance',
		]);
	});

	it('groups milestones in payment fee order while preserving milestone order within each group', async () => {
		activeProposal = {
			...sampleProposal,
			proposalTypes: ['Build', 'Maintenance'],
			milestones: [
				{ type: 'Maintenance', date: 'Month 1', milestone: 'Maintenance start' },
				{ type: 'Build', date: 'Week 1', milestone: 'Build start' },
				{ type: 'Build', date: 'Week 2', milestone: 'Build review' },
			],
			paymentFees: [
				{ type: 'Build', amount: 500, amountNote: 'One-time', isDiscounted: false, description: ['Build description'] },
				{ type: 'Maintenance', amount: 200, amountNote: 'Monthly', isDiscounted: false, description: ['Maintenance description'] },
			],
		};
		const { default: Page } = await import('../../src/app/(pages)/proposal/proposal-template');
		const { container } = render(<Page files={['sample-proposal.json']} />);

		await waitFor(() => expect(container.querySelector('#proposal-milestones-section')).toBeTruthy());
		expect(Array.from(container.querySelectorAll('#proposal-milestones-section h3')).map((heading) => heading.textContent))
			.toEqual(['Build Milestones', 'Maintenance Milestones']);
		expect(container.querySelector('#proposal-milestones-section')).toHaveTextContent('Build Milestone 1 - Week 1 - Build start');
		expect(container.querySelector('#proposal-milestones-section')).toHaveTextContent('Build Milestone 2 - Week 2 - Build review');
		expect(container.querySelector('#proposal-milestones-section')).toHaveTextContent('Maintenance Milestone 1 - Month 1 - Maintenance start');
	});

	it('does not render the maintenance package note for a build-only proposal', async () => {
		const { default: Page } = await import('../../src/app/(pages)/proposal/proposal-template');
		const { container } = render(<Page files={['sample-proposal.json']} />);

		await waitFor(() => expect(container.querySelector('#proposal-deliverables-section')).toBeTruthy());
		expect(container.querySelector('#proposal-deliverables-section')).not.toHaveTextContent('The GROWTH Package includes all features');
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
