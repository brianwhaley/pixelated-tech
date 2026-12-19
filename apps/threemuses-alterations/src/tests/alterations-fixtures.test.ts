import { describe, expect, it } from 'vitest';
import { seedOrders, staff } from '@/app/alterations/fixture-data';
import dashboardPage from '@/app/data/pages/dashboard.json';
import intakePage from '@/app/data/pages/intake.json';
import ordersPage from '@/app/data/pages/orders.json';
import garmentDetailPage from '@/app/data/pages/garment-detail.json';
import calendarPage from '@/app/data/pages/calendar.json';
import appointmentsPage from '@/app/data/pages/appointments.json';
import customerPortalPage from '@/app/data/pages/customer-portal.json';
import reportsSettingsPage from '@/app/data/pages/reports-settings.json';
import notificationsPage from '@/app/data/pages/notifications.json';
import squarePaymentsPage from '@/app/data/pages/square-payments.json';
import accountingPage from '@/app/data/pages/accounting.json';
import profitabilityPage from '@/app/data/pages/profitability.json';
import serviceCatalogPage from '@/app/data/pages/service-catalog.json';
import settingsPage from '@/app/data/pages/settings.json';

describe('alterations prototype fixtures', () => {
	it('provides fictional orders with garment production records', () => {
		expect(seedOrders.length).toBeGreaterThan(0);
		expect(seedOrders.every(order => order.garments.length > 0)).toBe(true);
		expect(seedOrders.flatMap(order => order.garments).every(garment => garment.dueDate && garment.status)).toBe(true);
	});

	it('provides staff assignments used by the workspace', () => {
		expect(staff).toHaveLength(5);
		expect(staff.every(name => name.length > 0)).toBe(true);
	});

	it('defines every page as a tree of shared PageBuilder components', () => {
		const pages = [dashboardPage, intakePage, ordersPage, garmentDetailPage, calendarPage, appointmentsPage, customerPortalPage, notificationsPage, squarePaymentsPage, accountingPage, profitabilityPage, serviceCatalogPage, reportsSettingsPage, settingsPage];
		const serializedPages = JSON.stringify(pages);
		expect(serializedPages).not.toMatch(/AlterationDashboard|AlterationWorkQueue|AlterationIntakeForm|OperationsReport/);
		expect(serializedPages).toContain('"component":"Table"');
		expect(serializedPages).toContain('"component":"FormEngine"');
		expect(serializedPages).toContain('"onSubmitHandler":"createOrder"');
		expect(serializedPages).toContain('"onClick":"approveCustomerPortal"');
		expect(serializedPages).toContain('"onClick":"acknowledgeNotifications"');
		expect(serializedPages).toContain('"onClick":"resetServices"');
		expect(serializedPages).toContain('"onSubmitHandler":"saveCatalogService"');
		expect(serializedPages).toContain('"onSubmitHandler":"saveSettings"');
		expect(serializedPages).toContain('"onSubmitHandler":"queueNotification"');
		expect(serializedPages).toContain('"onSubmitHandler":"reviewAccountingForm"');
		expect(serializedPages).toContain('"onSubmitHandler":"saveProfitability"');
		expect(serializedPages).toContain('"onSubmitHandler":"recordPayment"');
		expect(serializedPages).not.toContain('"handler":"openGarment"');
	});
});
