import { describe, expect, it } from 'vitest';
import { alterationServices, seedOrders, staff } from '@/app/alterations/fixture-data';
import { createPrototypeDatabase, createPrototypeNotification, deleteService, getOrderRevenue, getProfitabilitySummary, getServiceTotals, isAppointmentConflict, markPrototypeNotificationsReviewed, migratePrototypeDatabase, saveService } from '@/app/alterations/prototype-state';

describe('alteration prototype state', () => {
	it('calculates labor and price using the complexity multiplier', () => {
		const totals = getServiceTotals(alterationServices, ['Pants hem', 'Seam repair'], 1.5);
		expect(totals.minutes).toBe(53);
		expect(totals.price).toBe(60);
	});

	it('migrates older local data while preserving the current defaults', () => {
		const fallback = createPrototypeDatabase(seedOrders, alterationServices, staff);
		const migrated = migratePrototypeDatabase({ orders: seedOrders.slice(0, 1) }, fallback);
		expect(migrated.version).toBe(3);
		expect(migrated.orders).toHaveLength(1);
		expect(migrated.catalog).toEqual(alterationServices);
		expect(migrated.appointments).toEqual([]);
	});

	it('seeds stateful notifications from active garments and persists review state', () => {
		const database = createPrototypeDatabase(seedOrders, alterationServices, staff);
		expect(database.notifications).toHaveLength(4);
		expect(database.notifications.every(notification => notification.status === 'Queued preview')).toBe(true);
		expect(markPrototypeNotificationsReviewed(database.notifications).every(notification => notification.status === 'Reviewed')).toBe(true);
	});

	it('supports persisted catalog CRUD and settings defaults', () => {
		const database = createPrototypeDatabase(seedOrders, alterationServices, staff);
		const added = { name: 'Lining repair', category: 'Everyday', minutes: 40, price: 48 };
		const edited = { ...added, price: 52 };
		const withAdded = saveService(database.catalog, added);
		expect(withAdded).toContainEqual(added);
		expect(saveService(withAdded, edited, added.name)).toContainEqual(edited);
		expect(deleteService(withAdded, added.name)).not.toContainEqual(added);
		expect(database.settings.businessHours.open).toBe('09:00');
		expect(database.settings.scheduling.bufferDays).toBe(2);
	});

	it('creates queued notification records for local workflows', () => {
		const notification = createPrototypeNotification({
			event: 'Pickup reminder',
			channel: 'SMS',
			contact: '555-0101',
			message: 'Your garment is ready.',
			due: '2026-12-20',
		});
		expect(notification.id).toMatch(/^NOT-/);
		expect(notification.status).toBe('Queued preview');
	});

	it('calculates revenue and contribution from garment quotes and labor', () => {
		const database = createPrototypeDatabase(seedOrders, alterationServices, staff);
		database.orders[0].garments[0].quotedPrice = 120;
		expect(getOrderRevenue(database.orders[0])).toBe(195);
		expect(getProfitabilitySummary(database).revenue).toBeGreaterThan(120);
		const summary = getProfitabilitySummary(database);
		expect(summary.contribution).toBeLessThan(summary.revenue);
	});

	it('rejects overlapping appointments for the same employee only', () => {
		const appointments = [{ id: 'APT-1', day: '2026-12-20', start: 600, duration: 30, type: 'Fitting', staff: 'Aimee Crsn', customer: 'Morgan', source: 'Staff', status: 'Confirmed' as const, created: '2026-12-01' }];
		expect(isAppointmentConflict(appointments, { day: '2026-12-20', start: 615, duration: 30, staff: 'Aimee Crsn' })).toBe(true);
		expect(isAppointmentConflict(appointments, { day: '2026-12-20', start: 615, duration: 30, staff: 'Wendy Helms' })).toBe(false);
	});
});
