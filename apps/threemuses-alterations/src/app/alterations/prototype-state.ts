import type { AlterationOrder, Garment } from './page-types';

export const prototypeStatuses = [
	'Received',
	'Scheduled',
	'In Progress',
	'Ready for Fitting',
	'Fitting Scheduled',
	'Final Adjustments',
	'Quality Control',
	'Ready for Pickup',
	'Completed',
	'Blocked',
	'Rework',
	'Cancelled',
] as const;

export type PrototypeStatus = typeof prototypeStatuses[number];

export const prototypeConfig = {
	bufferDays: 2,
	turnaroundDays: { Everyday: 14, Formalwear: 21, Bridal: 60 },
	fittingMinutes: { Everyday: 30, Formalwear: 30, Bridal: 60 },
	rushFee: 0,
	pickupReminderDays: 7,
};

export type ServiceDefinition = {
	name: string;
	category: string;
	minutes: number;
	price: number;
	materialsCost?: number;
	complexityGuidance?: string;
	active?: boolean;
	garmentCategories?: string[];
};

export type PrototypeSettings = {
	businessHours: { open: string; close: string; days: string };
	notifications: { email: boolean; sms: boolean; customerUpdates: boolean };
	scheduling: { bufferDays: number; rushFee: number; pickupReminderDays: number };
	prototype: { hoursPerDay: number; targetRevenuePerHour: number; directLaborCostPerHour: number };
	holidays?: string[];
	notificationTemplates?: Record<string, string>;
};

export type PrototypeAppointment = {
	id: string;
	day: string;
	start: number;
	duration: number;
	type: string;
	staff: string;
	customer: string;
	orderId?: string;
	source: string;
	status: 'Confirmed' | 'Cancelled' | 'Completed';
	created: string;
};

export type PrototypeNotification = {
	id: string;
	event: string;
	orderId?: string;
	channel: 'SMS' | 'Email';
	contact: string;
	message: string;
	due: string;
	status: 'Queued preview' | 'Missing contact' | 'Consent required' | 'Cancelled' | 'Expired' | 'Reviewed';
};

export function createPrototypeNotification(input: Omit<PrototypeNotification, 'id' | 'status'>): PrototypeNotification {
	return { ...input, id: `NOT-${Date.now()}`, status: 'Queued preview' };
}

export type PrototypePayment = {
	reference: string;
	orderId: string;
	amount: number;
	tax: number;
	fee: number;
	channel: 'In-store POS' | 'Online portal';
	created: string;
	parentReference?: string;
};

export type PrototypeDatabase = {
	version: number;
	orders: AlterationOrder[];
	catalog: ServiceDefinition[];
	staff: string[];
	hoursPerDay: number;
	targetRevenuePerHour: number;
	directLaborCostPerHour: number;
	appointments: PrototypeAppointment[];
	notifications: PrototypeNotification[];
	payments: PrototypePayment[];
	squareCustomers: Array<{ id: string; name: string; email: string }>;
	accounting: {
		day?: string;
		mapping: Record<string, string>;
		days: Record<string, { payout?: number; quickBooks?: number; prepayments?: number; reviewed?: boolean }>;
	};
	profitability: {
		wages: Record<string, number | null>;
		owners: string[];
		payrollBurden: number;
		monthlyOverhead: number | null;
		targetMargin: number;
		targetUtilization: number;
		reworkMinutes: Record<string, number>;
	};
	settings: PrototypeSettings;
};

export const appointmentTypes: Record<string, number> = {
	'Initial everyday alteration fitting': 30,
	"Men's suit fitting": 30,
	"Women's formalwear fitting": 30,
	'Initial bridal fitting': 60,
	'Follow-up bridal fitting': 60,
	'Dance costume fitting': 30,
	'Final fitting': 30,
	'Garment pickup': 15,
};

export function createPrototypeDatabase(orders: AlterationOrder[], services: ServiceDefinition[], staff: string[]): PrototypeDatabase {
	return {
		version: 3,
		orders,
		catalog: services,
		staff,
		hoursPerDay: 5,
		targetRevenuePerHour: 65,
		directLaborCostPerHour: 25,
		appointments: [],
		notifications: createPrototypeNotifications(orders),
		payments: [],
		squareCustomers: [],
		accounting: { mapping: {}, days: {} },
		profitability: {
			wages: Object.fromEntries(staff.map(name => [name, 20])),
			owners: [],
			payrollBurden: 15,
			monthlyOverhead: null,
			targetMargin: 50,
			targetUtilization: 80,
			reworkMinutes: {},
		},
		settings: {
			businessHours: { open: '09:00', close: '17:00', days: 'Monday-Friday' },
			notifications: { email: true, sms: false, customerUpdates: true },
			scheduling: { bufferDays: prototypeConfig.bufferDays, rushFee: prototypeConfig.rushFee, pickupReminderDays: prototypeConfig.pickupReminderDays },
			prototype: { hoursPerDay: 5, targetRevenuePerHour: 65, directLaborCostPerHour: 25 },
		},
	};
}

export function createPrototypeNotifications(orders: AlterationOrder[]): PrototypeNotification[] {
	return orders.flatMap(order => order.garments
		.filter(garment => isProductionActive(garment))
		.map(garment => ({
			id: `NOT-${garment.id}`,
			event: 'Production update',
			orderId: order.id,
			channel: 'Email' as const,
			contact: order.email,
			message: `${garment.description} is ${garment.status}.`,
			due: garment.dueDate,
			status: 'Queued preview' as const,
		})));
}

export function markPrototypeNotificationsReviewed(notifications: PrototypeNotification[]) {
	return notifications.map(notification => ({ ...notification, status: 'Reviewed' as const }));
}

export function migratePrototypeDatabase(value: unknown, fallback: PrototypeDatabase): PrototypeDatabase {
	if (!value || typeof value !== 'object') return fallback;
	const candidate = value as Partial<PrototypeDatabase>;
	const catalog = Array.isArray(candidate.catalog) ? candidate.catalog : fallback.catalog;
	const orders = (Array.isArray(candidate.orders) ? candidate.orders : fallback.orders).map(order => ({
		...order,
		garments: order.garments.map(garment => garment.quotedPrice === undefined
			? { ...garment, quotedPrice: getServiceTotals(catalog, garment.services, garment.complexityMultiplier ?? 1).price }
			: garment),
	}));
	return {
		...fallback,
		...candidate,
		version: 3,
		orders,
		catalog,
		staff: Array.isArray(candidate.staff) ? candidate.staff : fallback.staff,
		appointments: Array.isArray(candidate.appointments) ? candidate.appointments : [],
		notifications: Array.isArray(candidate.notifications) ? candidate.notifications : [],
		payments: Array.isArray(candidate.payments) ? candidate.payments : [],
		squareCustomers: Array.isArray(candidate.squareCustomers) ? candidate.squareCustomers : [],
		accounting: { ...fallback.accounting, ...(candidate.accounting ?? {}) },
		profitability: { ...fallback.profitability, ...(candidate.profitability ?? {}) },
		settings: {
			...fallback.settings,
			...(candidate.settings ?? {}),
			businessHours: { ...fallback.settings.businessHours, ...(candidate.settings?.businessHours ?? {}) },
			notifications: { ...fallback.settings.notifications, ...(candidate.settings?.notifications ?? {}) },
			scheduling: { ...fallback.settings.scheduling, ...(candidate.settings?.scheduling ?? {}) },
			prototype: { ...fallback.settings.prototype, ...(candidate.settings?.prototype ?? {}) },
		},
	};
}

export function saveService(services: ServiceDefinition[], service: ServiceDefinition, originalName?: string) {
	const withoutOriginal = originalName
		? services.filter(existing => existing.name !== originalName)
		: services;
	return [...withoutOriginal.filter(existing => existing.name !== service.name), service];
}

export function deleteService(services: ServiceDefinition[], name: string) {
	return services.filter(service => service.name !== name);
}

export function getServiceTotals(services: ServiceDefinition[], names: string[], multiplier = 1) {
	const selected = services.filter(service => names.includes(service.name));
	return {
		minutes: Math.ceil(selected.reduce((total, service) => total + service.minutes, 0) * multiplier),
		price: selected.reduce((total, service) => total + service.price, 0) * multiplier,
	};
}

export function getOrderRevenue(order: AlterationOrder) {
	return order.garments.reduce((total, garment) => total + (garment.quotedPrice ?? 0), 0);
}

export function isAppointmentConflict(appointments: PrototypeAppointment[], candidate: Pick<PrototypeAppointment, 'day' | 'start' | 'duration' | 'staff'>) {
	return appointments.some(appointment => appointment.status !== 'Cancelled'
		&& appointment.staff === candidate.staff
		&& appointment.day === candidate.day
		&& appointment.start < candidate.start + candidate.duration
		&& candidate.start < appointment.start + appointment.duration);
}

export function getProfitabilitySummary(database: PrototypeDatabase) {
	const revenue = database.orders.reduce((total, order) => total + getOrderRevenue(order), 0);
	const actualMinutes = database.orders.flatMap(order => order.garments).reduce((total, garment) => total + garment.actualMinutes, 0);
	const laborCost = actualMinutes / 60 * database.directLaborCostPerHour;
	const materials = database.orders.flatMap(order => order.garments).reduce((total, garment) => total + (garment.materialsCost ?? 0), 0);
	const payrollBurden = laborCost * (database.profitability.payrollBurden / 100);
	const overhead = (database.profitability.monthlyOverhead ?? 0);
	return {
		revenue,
		actualMinutes,
		laborCost,
		materials,
		payrollBurden,
		overhead,
		contribution: revenue - laborCost - materials - payrollBurden - overhead,
		revenuePerHour: actualMinutes ? revenue / (actualMinutes / 60) : 0,
	};
}

export function isProductionActive(garment: Garment) {
	return garment.status !== 'Completed' && garment.status !== 'Cancelled';
}
