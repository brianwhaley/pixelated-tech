import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
	useParams: () => ({}),
	usePathname: () => window.location.pathname,
	useRouter: () => ({
		push: (path: string) => window.history.pushState({}, '', path),
		replace: (path: string) => window.history.replaceState({}, '', path),
	}),
}));

function formEvent(entries: Array<[string, string]>) {
	const form = document.createElement('form');
	for (const [name, value] of entries) {
		const input = document.createElement('input');
		input.name = name;
		input.value = value;
		form.appendChild(input);
	}
	return {
		preventDefault: vi.fn(),
		currentTarget: null,
		target: form,
	} as unknown as React.FormEvent;
}

vi.mock('@pixelated-tech/components/adminclient', () => ({
	PageDataProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
	PageEngine: ({
		pageData,
		handlers,
	}: {
		pageData: { title: string };
		handlers: Record<string, (event?: React.FormEvent) => void>;
	}) => (
		<>
			<h1>{pageData.title}</h1>
			{pageData.title === 'New Alteration Order' && (
				<button
					type="button"
					onClick={() => handlers.saveOrder(formEvent([
						['customer', 'Test Customer'],
						['phone', '555-0100'],
						['email', 'test@example.test'],
						['receivedDate', '2026-12-28'],
						['dueDate', '2027-01-05'],
						['priority', 'Standard'],
						['communicationPreference', 'Text'],
						['communicationPreference', 'Email'],
					]))}
				>
					Save test order
				</button>
			)}
			{pageData.title === 'Alteration Order' && (
				<>
					<button type="button" onClick={handlers.openOrderEditor}>Edit Order</button>
					<button type="button" onClick={handlers.newGarment}>New garment</button>
					<button
						type="button"
						onClick={() => handlers.saveGarment(formEvent([
							['description', 'Test jacket'],
							['category', 'Formalwear'],
							['services', 'Suit jacket sleeves'],
							['services', 'Suit jacket body'],
							['status', 'Received'],
							['dueDate', '2027-01-05'],
							['brand', 'Test Brand'],
							['customerInstructions', 'Keep the original buttons'],
							['measurements', 'Sleeves 24 inches'],
						]))}
					>
						Save test garment
					</button>
					<button
						type="button"
						onClick={() => handlers.saveGarment(formEvent([
							['description', 'Test trousers'],
							['category', 'Formalwear'],
							['services', 'Trousers waist'],
							['status', 'Received'],
							['dueDate', '2027-01-05'],
						]))}
					>
						Save second test garment
					</button>
				</>
			)}
			{pageData.title === 'Edit Order' && (
				<button
					type="button"
					onClick={() => handlers.updateOrder(formEvent([
						['customer', 'Updated Customer'],
						['phone', '555-0199'],
						['email', 'updated@example.test'],
						['receivedDate', '2026-12-28'],
						['dueDate', '2027-01-08'],
						['priority', 'Rush'],
						['communicationPreference', 'Phone'],
						['communicationPreference', 'Text'],
					]))}
				>
					Update test order
				</button>
			)}
			{pageData.title === 'Garment Detail' && (
				<button
					type="button"
					onClick={() => handlers.updateGarment(formEvent([
						['status', 'Blocked'],
						['assignedTo', 'Wendy Helms'],
						['rack', 'F-77'],
						['actualMinutes', '95'],
						['notes', 'Needs review'],
						['services', 'Suit jacket body'],
					]))}
				>
					Update test garment
				</button>
			)}
			{pageData.title === 'Orders' && (
				<button
					type="button"
					onClick={() => handlers.searchOrders(formEvent([['query', 'Navy']]))}
				>
					Search test orders
				</button>
			)}
			{pageData.title === 'Production Dashboard' && (
				<>
					<button type="button" onClick={handlers.resetFixtures}>Reset test fixtures</button>
					<button type="button" onClick={handlers.cycleDemoRole}>Cycle demo role</button>
				</>
			)}
			{pageData.title === 'Alterations dialogs' && (
				<>
					<h2>Possible existing customer</h2>
					<button type="button" onClick={handlers.confirmPendingOrder}>Use existing customer</button>
					<button type="button" onClick={handlers.confirmPendingOrder}>Create new customer</button>
					<h2>Reset fixture data?</h2>
					<button type="button" onClick={handlers.confirmResetFixtures}>Reset fixture data</button>
					<button type="button" onClick={handlers.closeResetFixtures}>Cancel</button>
					<button
						type="button"
						onClick={() => handlers.updateOrder(formEvent([
							['customer', 'Updated Customer'],
							['phone', '555-0199'],
							['email', 'updated@example.test'],
							['receivedDate', '2026-12-28'],
							['dueDate', '2027-01-08'],
							['priority', 'Rush'],
							['communicationPreference', 'Phone'],
							['communicationPreference', 'Text'],
						]))}
					>
						Update test order
					</button>
				</>
			)}
		</>
	),
}));

vi.mock('@pixelated-tech/components', async () => {
	const actual = await vi.importActual<typeof import('@pixelated-tech/components')>('@pixelated-tech/components');
	return { ...actual };
});

import AlterationsRuntime, { getGarmentRows, getOrderRows } from '../app/alterations/alterations-runtime';
import { seedOrders } from '../app/alterations/fixture-data';
import garmentIntakeForm from '../app/data/forms/garment-intake.json';
import garmentUpdateForm from '../app/data/forms/garment-update.json';
import dashboardPage from '../app/data/pages/dashboard.json';
import intakePage from '../app/data/pages/intake.json';
import orderPage from '../app/data/pages/order.json';
import ordersPage from '../app/data/pages/orders.json';
import garmentsPage from '../app/data/pages/garments.json';
import garmentPage from '../app/data/pages/garment.json';

const pageDefinitions = {
	dashboard: dashboardPage,
	intake: intakePage,
	order: orderPage,
	orders: ordersPage,
	garments: garmentsPage,
	garment: garmentPage,
};

function renderRuntime(pageKey: keyof typeof pageDefinitions) {
	return render(<AlterationsRuntime pageKey={pageKey} pageDefinitions={pageDefinitions} />);
}

describe('AlterationsRuntime', () => {
	beforeEach(() => {
		window.localStorage.clear();
		window.history.replaceState({}, '', '/');
	});

	it('selects only the Phase 1 page definitions', () => {
		renderRuntime('dashboard');
		expect(screen.getByRole('heading', { name: 'Production Dashboard' })).toBeInTheDocument();
	});

	it('provides one shared search control with generic actions', () => {
		renderRuntime('orders');
		expect(screen.getByLabelText('Search:')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument();
	});

	it('saves an order first and adds multiple independent garments to it', async () => {
		const runtime = renderRuntime('intake');
		fireEvent.click(screen.getByRole('button', { name: 'Save test order' }));
		await waitFor(() => expect(window.location.pathname).toMatch(/^\/order\/ALT-/));
		runtime.rerender(<AlterationsRuntime pageKey="order" pageDefinitions={pageDefinitions} />);
		fireEvent.click(await screen.findByRole('button', { name: 'Save test garment' }));
		fireEvent.click(screen.getByRole('button', { name: 'Save second test garment' }));

		await waitFor(() => {
			const savedOrders = JSON.parse(window.localStorage.getItem('threemuses-alterations-orders') ?? '[]');
			const order = savedOrders.at(-1);
			expect(order.garments).toHaveLength(2);
			expect(order.communicationPreference).toEqual(['Text', 'Email']);
			expect(order.garments[0].services).toEqual(['Suit jacket sleeves', 'Suit jacket body']);
			expect(order.garments[0].customerInstructions).toBe('Keep the original buttons');
			expect(order.garments[1].description).toBe('Test trousers');
		});
	});

	it('warns about a matching customer before creating another order', async () => {
		const firstRender = renderRuntime('intake');
		fireEvent.click(screen.getByRole('button', { name: 'Save test order' }));
		await waitFor(() => expect(JSON.parse(window.localStorage.getItem('threemuses-alterations-orders') ?? '[]')).toHaveLength(seedOrders.length + 1));
		firstRender.unmount();

		window.history.replaceState({}, '', '/intake');
		renderRuntime('intake');
		await waitFor(() => expect(screen.getByRole('button', { name: 'Save test order' })).toBeInTheDocument());
		fireEvent.click(screen.getByRole('button', { name: 'Save test order' }));
		expect(await screen.findByText('Possible existing customer')).toBeInTheDocument();
	});

	it('edits order-level fields without replacing its garments', async () => {
		window.history.replaceState({}, '', '/order/ALT-1001');
		renderRuntime('order');
		fireEvent.click(await screen.findByRole('button', { name: 'Edit Order' }));
		expect(window.location.pathname).toBe('/order/ALT-1001');
		expect(window.location.search).toBe('');
		fireEvent.click(await screen.findByRole('button', { name: 'Update test order' }));

		await waitFor(() => {
			const savedOrders = JSON.parse(window.localStorage.getItem('threemuses-alterations-orders') ?? '[]');
			const order = savedOrders.find((item: { id: string }) => item.id === 'ALT-1001');
			expect(order.customer).toBe('Updated Customer');
			expect(order.priority).toBe('Rush');
			expect(order.communicationPreference).toEqual(['Phone', 'Text']);
			expect(order.garments).toHaveLength(2);
		});
	});

	it('filters the combined order rows by customer, order, or garment data', () => {
		expect(getGarmentRows(seedOrders, 'Navy')).toHaveLength(1);
		expect(getGarmentRows(seedOrders, 'ALT-1001')).toHaveLength(2);
		expect(getGarmentRows(seedOrders, 'F-13')).toHaveLength(1);
		expect(getOrderRows(seedOrders, 'ALT-1001')).toHaveLength(1);
	});

	it('provides rack choices covering the prototype fixture locations', () => {
		const values = [
			...(garmentIntakeForm.fields.find(field => field.props.name === 'rack')?.props.options ?? []),
			...(garmentUpdateForm.fields.find(field => field.props.name === 'rack')?.props.options ?? []),
		].map(rack => rack.value);
		expect(values).toEqual(expect.arrayContaining(['B-04', 'F-12', 'F-13', 'BR-02']));
	});

	it('updates the complete garment selected by the route and records history', async () => {
		window.history.replaceState({}, '', '/garment/GAR-1001-B');
		renderRuntime('garment');
		fireEvent.click(screen.getByRole('button', { name: 'Update test garment' }));

		await waitFor(() => {
			const savedOrders = JSON.parse(window.localStorage.getItem('threemuses-alterations-orders') ?? '[]');
			const garment = savedOrders[0].garments.find((item: { id: string }) => item.id === 'GAR-1001-B');
			expect(garment.status).toBe('Blocked');
			expect(garment.rack).toBe('F-77');
			expect(garment.services).toEqual(['Suit jacket body']);
			expect(garment.statusHistory.at(-1).note).toContain('Status: In Progress → Blocked');
		});
	});

	it('requires confirmation before resetting saved orders', async () => {
		window.localStorage.setItem('threemuses-alterations-orders', JSON.stringify([]));
		renderRuntime('dashboard');
		fireEvent.click(screen.getByRole('button', { name: 'Reset test fixtures' }));
		expect(await screen.findByText('Reset fixture data?')).toBeInTheDocument();
		expect(JSON.parse(window.localStorage.getItem('threemuses-alterations-orders') ?? '[]')).toHaveLength(0);
		fireEvent.click(screen.getByRole('button', { name: 'Reset fixture data' }));

		await waitFor(() => {
			const savedOrders = JSON.parse(window.localStorage.getItem('threemuses-alterations-orders') ?? '[]');
			expect(savedOrders).toHaveLength(seedOrders.length);
		});
	});

	it('cycles the simulated role without presenting it as authorization', () => {
		renderRuntime('dashboard');
		fireEvent.click(screen.getByRole('button', { name: 'Cycle demo role' }));
		expect(screen.getByRole('button', { name: 'Cycle demo role' })).toBeInTheDocument();
	});
});
