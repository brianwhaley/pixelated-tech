'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { ActionButton } from '@pixelated-tech/components';
import { PageDataProvider, PageEngine } from '@pixelated-tech/components/adminclient';
import type { AlterationOrder, Garment, PageKey, OrderStatus } from './page-types';
import { alterationServices, seedOrders, staff } from './fixture-data';
import {
	createPrototypeDatabase,
	createPrototypeNotification,
	getOrderRevenue,
	getProfitabilitySummary,
	getServiceTotals,
	isAppointmentConflict,
	isProductionActive,
	migratePrototypeDatabase,
	markPrototypeNotificationsReviewed,
	saveService,
	deleteService,
	type PrototypeAppointment,
	type PrototypeDatabase,
} from './prototype-state';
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
import intakeForm from '@/app/data/forms/alteration-intake.json';
import garmentUpdateForm from '@/app/data/forms/garment-update.json';
import appointmentForm from '@/app/data/forms/appointment-booking.json';
import paymentForm from '@/app/data/forms/payment-preview.json';
import accountingForm from '@/app/data/forms/accounting-review.json';
import serviceForm from '@/app/data/forms/service.json';
import settingsForm from '@/app/data/forms/settings.json';
import notificationForm from '@/app/data/forms/notification.json';
import profitabilityForm from '@/app/data/forms/profitability.json';

type PageDefinition = { title: string; description: string; components: any[] };
function normalizeFormOptions<T extends { fields?: Array<{ component?: string; props?: { options?: Array<Record<string, string>> } }> }>(form: T): T {
	return {
		...form,
		fields: form.fields?.map(field => field.component === 'FormCheckbox' && field.props?.options
			? {
				...field,
				props: {
					...field.props,
					options: field.props.options.map(option => ({ ...option, text: option.text ?? option.label ?? option.value })),
				},
			}
			: field),
	} as T;
}
const pageDefinitions: Record<PageKey, PageDefinition> = {
	dashboard: dashboardPage, intake: intakePage, orders: ordersPage, 'garment-detail': garmentDetailPage,
	calendar: calendarPage, appointments: appointmentsPage, 'customer-portal': customerPortalPage,
	notifications: notificationsPage, 'square-payments': squarePaymentsPage, accounting: accountingPage,
	profitability: profitabilityPage, 'service-catalog': serviceCatalogPage, 'reports-settings': reportsSettingsPage, settings: settingsPage,
};

const storageKey = 'muses-v1';

function initialDatabase() {
	return createPrototypeDatabase(seedOrders, alterationServices, staff);
}

function loadDatabase() {
	if (typeof window === 'undefined') return initialDatabase();
	try {
		const stored = window.localStorage.getItem(storageKey);
		if (stored) return migratePrototypeDatabase(JSON.parse(stored), initialDatabase());
		const legacy = window.localStorage.getItem('three-muses-alterations-orders');
		return legacy ? migratePrototypeDatabase({ orders: JSON.parse(legacy) }, initialDatabase()) : initialDatabase();
	} catch (error) {
		console.error('Unable to load alteration prototype data:', error);
		return initialDatabase();
	}
}

function rowsForGarments(garments: Array<Garment & { order: AlterationOrder }>, onOpen: (garmentId: string) => void) {
	return garments.map(item => ({
		'Ticket / Customer': `${item.order.id} — ${item.order.customer}`,
		Garment: item.description,
		Assigned: item.assignedTo,
		Rack: item.rack,
		Due: item.dueDate,
		Status: item.status,
		Open: <ActionButton id={`open-${item.id}`} text="Open" onClick={() => onOpen(item.id)} />,
	}));
}

function appointmentRows(appointments: PrototypeAppointment[], onCancel: (id: string) => void, onComplete: (id: string) => void) {
	return appointments.map(appointment => ({
		'Date / time': `${appointment.day} ${String(Math.floor(appointment.start / 60)).padStart(2, '0')}:${String(appointment.start % 60).padStart(2, '0')}`,
		Customer: appointment.customer,
		Service: appointment.type,
		Employee: appointment.staff,
		Status: appointment.status,
		Action: appointment.status === 'Confirmed' ? <><ActionButton id={`cancel-${appointment.id}`} text="Cancel" onClick={() => onCancel(appointment.id)} /><ActionButton id={`complete-${appointment.id}`} text="Complete" onClick={() => onComplete(appointment.id)} /></> : '',
	}));
}

function appointmentAvailabilityRows(database: PrototypeDatabase) {
	const day = new Date().toISOString().slice(0, 10);
	const [openHour, openMinute] = database.settings.businessHours.open.split(':').map(Number);
	const [closeHour, closeMinute] = database.settings.businessHours.close.split(':').map(Number);
	const open = openHour * 60 + openMinute;
	const close = closeHour * 60 + closeMinute;
	return Array.from({ length: Math.min(8, Math.max(0, Math.floor((close - open) / 15))) }, (_, index) => {
		const start = open + index * 15;
		const occupied = database.appointments.some(appointment => appointment.day === day && appointment.start <= start && appointment.start + appointment.duration > start);
		return {
			Date: day,
			'Available time': `${String(Math.floor(start / 60)).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}`,
			Employee: database.staff[index % Math.max(1, database.staff.length)],
			Status: occupied ? 'Booked' : 'Available',
		};
	});
}

export default function AlterationsWorkspace({ pageKey }: { pageKey: PageKey }) {
	const [database, setDatabase] = useState<PrototypeDatabase>(initialDatabase);
	const [editingServiceName, setEditingServiceName] = useState<string | null>(null);
	const searchParams = useSearchParams();
	const page = pageDefinitions[pageKey];

	useEffect(() => setDatabase(loadDatabase()), []);

	const persist = useCallback((next: PrototypeDatabase) => {
		setDatabase(next);
		window.localStorage.setItem(storageKey, JSON.stringify(next));
	}, []);

	const resetFixtures = useCallback(() => persist(initialDatabase()), [persist]);
	const orders = database.orders;
	const garments = useMemo(() => orders.flatMap(order => order.garments.map(garment => ({ ...garment, order }))), [orders]);
	const selectedGarment = useMemo(
		() => garments.find(item => item.id === searchParams.get('garmentId'))
			?? garments.find(item => item.order.id === searchParams.get('orderId'))
			?? garments[0],
		[garments, searchParams],
	);
	const activeGarments = garments.filter(item => isProductionActive(item));

	const openGarment = useCallback((garmentId: string) => {
		window.location.assign(`/garment-detail?garmentId=${encodeURIComponent(garmentId)}`);
	}, []);

	const openCustomerPortal = useCallback((orderId: string) => {
		window.location.assign(`/customer-portal?orderId=${encodeURIComponent(orderId)}`);
	}, []);

	function createOrder(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const selectedServices = form.getAll('services').map(String);
		const multiplier = Number(form.get('complexityMultiplier') || 1);
		const totals = getServiceTotals(database.catalog, selectedServices, multiplier);
		const quotedPrice = Number(form.get('quotedPrice') || totals.price);
		const paidToDate = Number(form.get('paidToDate') || 0);
		const id = `ALT-${Math.floor(1000 + Math.random() * 8999)}`;
		const dueDate = String(form.get('dueDate') || '');
		const receivedDate = String(form.get('receivedDate') || new Date().toISOString().slice(0, 10));
		const garment: Garment = {
			id: `${id}-A`,
			description: String(form.get('garment') || ''),
			category: String(form.get('category') || 'Everyday'),
			services: selectedServices.length ? selectedServices : ['Service review pending'],
			status: String(form.get('status') || 'Received') as OrderStatus,
			assignedTo: String(form.get('assignedTo') || database.staff[0]),
			rack: String(form.get('rack') || 'UNASSIGNED'),
			dueDate,
			eventDate: String(form.get('eventDate') || ''),
			measurements: String(form.get('measurements') || ''),
			notes: String(form.get('measurements') || ''),
			estimatedMinutes: totals.minutes,
			actualMinutes: Number(form.get('actualMinutes') || 0),
			complexityMultiplier: multiplier,
			quotedPrice,
			paidToDate,
			materialsCost: Number(form.get('materialsCost') || 0),
			photoName: (form.get('photo') as File)?.name || '',
			statusHistory: [{ status: String(form.get('status') || 'Received') as OrderStatus, at: new Date().toISOString() }],
		};
		const order: AlterationOrder = {
			id,
			customer: String(form.get('customer') || ''),
			phone: String(form.get('phone') || ''),
			email: String(form.get('email') || ''),
			receivedDate,
			dueDate,
			eventDate: String(form.get('eventDate') || ''),
			priority: form.get('priority') === 'Rush' ? 'Rush' : 'Standard',
			balance: Math.max(0, quotedPrice - paidToDate),
			createdAt: new Date().toISOString(),
			garments: [garment],
		};
		persist({ ...database, orders: [...orders, order] });
		event.currentTarget.reset();
	}

	function updateGarment(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!selectedGarment) return;
		const form = new FormData(event.currentTarget);
		const status = String(form.get('status')) as OrderStatus;
		const now = new Date().toISOString();
		const nextGarment: Garment = {
			...selectedGarment,
			status,
			assignedTo: String(form.get('assignedTo') || selectedGarment.assignedTo),
			rack: String(form.get('rack') || selectedGarment.rack),
			actualMinutes: Number(form.get('actualMinutes') || 0),
			notes: String(form.get('notes') || ''),
			statusHistory: status === selectedGarment.status
				? selectedGarment.statusHistory
				: [...(selectedGarment.statusHistory ?? []), { status, at: now }],
		};
		const nextNotifications = status === selectedGarment.status
			? database.notifications
			: [...database.notifications, createPrototypeNotification({
				event: `Status changed to ${status}`,
				orderId: selectedGarment.order.id,
				channel: 'Email',
				contact: selectedGarment.order.email,
				message: `${selectedGarment.description} is now ${status}.`,
				due: new Date().toISOString().slice(0, 10),
			})];
		persist({
			...database,
			notifications: nextNotifications,
			orders: orders.map(order => order.id === selectedGarment.order.id
				? { ...order, garments: order.garments.map(garment => garment.id === selectedGarment.id ? nextGarment : garment) }
				: order),
		});
	}

	function cancelNotification(id: string) {
		persist({
			...database,
			notifications: database.notifications.map(notification => notification.id === id
				? { ...notification, status: 'Cancelled' as const }
				: notification),
		});
	}

	function queueNotification(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const contact = String(form.get('contact') || '').trim();
		const message = String(form.get('message') || '').trim();
		if (!contact || !message) return;
		const notification = createPrototypeNotification({
			event: String(form.get('event') || 'Manual prototype message'),
			orderId: String(form.get('orderId') || '') || undefined,
			channel: String(form.get('channel') || 'Email') as 'SMS' | 'Email',
			contact,
			message,
			due: String(form.get('due') || new Date().toISOString().slice(0, 10)),
		});
		persist({ ...database, notifications: [...database.notifications, notification] });
		event.currentTarget.reset();
	}

	function approveCustomerPortal() {
		if (!selectedGarment) return;
		const approvedAt = new Date().toISOString();
		persist({
			...database,
			orders: orders.map(order => order.id === selectedGarment.order.id
				? { ...order, approval: { name: order.customer, at: approvedAt } }
				: order),
		});
	}

	function requestPortalChange() {
		if (!selectedGarment) return;
		const notification = createPrototypeNotification({
			event: 'Customer change request',
			orderId: selectedGarment.order.id,
			channel: 'Email',
			contact: selectedGarment.order.email,
			message: `Customer requested a change to ${selectedGarment.description}.`,
			due: new Date().toISOString().slice(0, 10),
		});
		persist({ ...database, notifications: [...database.notifications, notification] });
	}

	function createAppointment(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const appointment: PrototypeAppointment = {
			id: `APT-${Date.now()}`,
			day: String(form.get('day') || new Date().toISOString().slice(0, 10)),
			start: String(form.get('start') || '09:00').split(':').reduce((minutes, part, index) => minutes + Number(part) * (index === 0 ? 60 : 1), 0),
			duration: Number(form.get('duration') || 30),
			type: String(form.get('type') || 'Initial everyday alteration fitting'),
			staff: String(form.get('staff') || database.staff[0]),
			customer: String(form.get('customer') || ''),
			orderId: String(form.get('orderId') || ''),
			source: 'Local staff preview',
			status: 'Confirmed',
			created: new Date().toISOString(),
		};
		if (!appointment.customer.trim()) return;
		if (isAppointmentConflict(database.appointments, appointment)) {
			window.alert('That employee already has an overlapping appointment.');
			return;
		}
		persist({
			...database,
			appointments: [...database.appointments, appointment],
			notifications: [...database.notifications, createPrototypeNotification({
				event: 'Appointment confirmed',
				orderId: appointment.orderId || undefined,
				channel: 'Email',
				contact: '',
				message: `${appointment.customer} has an appointment on ${appointment.day}.`,
				due: appointment.day,
			})],
		});
		event.currentTarget.reset();
	}

	function recordPayment(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const amount = Number(form.get('amount') || 0);
		const orderId = String(form.get('orderId') || '');
		if (!orderId || amount <= 0) return;
		const order = orders.find(item => item.id === orderId);
		if (!order || amount > order.balance) {
			window.alert('Payment cannot exceed the remaining balance.');
			return;
		}
		const tax = Math.round(amount * Number(form.get('taxRate') || 0) / 100 * 100);
		const fee = Math.round(amount * Number(form.get('feeRate') || 0) / 100 * 100);
		const payment: PrototypeDatabase['payments'][number] = {
			reference: `PAY-${Date.now()}`,
			orderId,
			amount: Math.round(amount * 100),
			tax,
			fee,
			channel: form.get('channel') === 'Online portal' ? 'Online portal' : 'In-store POS',
			created: new Date().toISOString(),
		};
		persist({
			...database,
			payments: [...database.payments, payment],
			notifications: [...database.notifications, createPrototypeNotification({
				event: 'Payment received',
				orderId,
				channel: 'Email',
				contact: order.email,
				message: `Payment received for ${orderId}: $${amount.toFixed(2)}.`,
				due: new Date().toISOString().slice(0, 10),
			})],
			orders: orders.map(order => order.id === orderId
				? { ...order, balance: Math.max(0, order.balance - amount) }
				: order),
		});
		event.currentTarget.reset();
	}

	function refundPayment(reference: string) {
		const payment = database.payments.find(item => item.reference === reference);
		if (!payment || payment.amount <= 0) return;
		const refund = { ...payment, reference: `REF-${Date.now()}`, amount: -payment.amount, parentReference: payment.reference };
		persist({ ...database, payments: [...database.payments, refund] });
	}

	function reviewAccountingForm(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const day = String(form.get('day') || new Date().toISOString().slice(0, 10));
		persist({
			...database,
			accounting: {
				...database.accounting,
				day,
				days: {
					...database.accounting.days,
					[day]: {
						payout: Number(form.get('payout') || 0),
						quickBooks: Number(form.get('quickBooks') || 0),
						prepayments: Number(form.get('prepayments') || 0),
						reviewed: true,
					},
				},
			},
		});
	}

	function reviewAccounting() {
		const day = new Date().toISOString().slice(0, 10);
		persist({
			...database,
			accounting: {
				...database.accounting,
				day,
				days: { ...database.accounting.days, [day]: { ...(database.accounting.days[day] ?? {}), reviewed: true } },
			},
		});
	}

	function saveProfitability(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		persist({
			...database,
			profitability: {
				...database.profitability,
				payrollBurden: Number(form.get('payrollBurden') || 0),
				targetMargin: Number(form.get('targetMargin') || 0),
				targetUtilization: Number(form.get('targetUtilization') || 0),
				monthlyOverhead: Number(form.get('monthlyOverhead') || 0),
			},
		});
	}

	function saveCatalogService(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const service = {
			name: String(form.get('name') || '').trim(),
			category: String(form.get('category') || 'Everyday'),
			minutes: Number(form.get('minutes') || 0),
			price: Number(form.get('price') || 0),
			materialsCost: Number(form.get('materialsCost') || 0),
			complexityGuidance: String(form.get('complexityGuidance') || ''),
			active: form.get('active') !== 'off',
			garmentCategories: String(form.get('garmentCategories') || '').split(',').map(value => value.trim()).filter(Boolean),
		};
		if (!service.name || service.minutes <= 0 || service.price < 0) return;
		persist({ ...database, catalog: saveService(database.catalog, service, editingServiceName ?? undefined) });
		setEditingServiceName(null);
		event.currentTarget.reset();
	}

	function removeCatalogService(name: string) {
		persist({ ...database, catalog: deleteService(database.catalog, name) });
		if (editingServiceName === name) setEditingServiceName(null);
	}

	function saveSettings(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		persist({
			...database,
			staff: String(form.get('staff') || '').split(',').map(name => name.trim()).filter(Boolean),
			settings: {
				businessHours: { open: String(form.get('open') || '09:00'), close: String(form.get('close') || '17:00'), days: String(form.get('days') || 'Monday-Friday') },
				notifications: { email: form.get('email') === 'on', sms: form.get('sms') === 'on', customerUpdates: form.get('customerUpdates') === 'on' },
				scheduling: { bufferDays: Number(form.get('bufferDays') || 0), rushFee: Number(form.get('rushFee') || 0), pickupReminderDays: Number(form.get('pickupReminderDays') || 0) },
				prototype: { hoursPerDay: Number(form.get('hoursPerDay') || 0), targetRevenuePerHour: Number(form.get('targetRevenuePerHour') || 0), directLaborCostPerHour: Number(form.get('directLaborCostPerHour') || 0) },
			},
			hoursPerDay: Number(form.get('hoursPerDay') || database.hoursPerDay),
			targetRevenuePerHour: Number(form.get('targetRevenuePerHour') || database.targetRevenuePerHour),
			directLaborCostPerHour: Number(form.get('directLaborCostPerHour') || database.directLaborCostPerHour),
		});
	}

	const resolvedGarmentUpdateForm = useMemo(() => ({
		...garmentUpdateForm,
		fields: garmentUpdateForm.fields.map(field => {
			const values: Record<string, string | number | boolean> = {
				status: selectedGarment?.status ?? 'Received',
				assignedTo: selectedGarment?.assignedTo ?? database.staff[0],
				rack: selectedGarment?.rack ?? '',
				actualMinutes: selectedGarment?.actualMinutes ?? 0,
				notes: selectedGarment?.notes ?? '',
			};
			const value = values[field.props.name as string];
			return value === undefined
				? field
				: {
					...field,
					props: field.props.type === 'checkbox'
						? { ...field.props, checked: undefined, defaultChecked: Boolean(value) }
						: { ...field.props, value: undefined, defaultValue: value },
				};
		}),
	}), [database.staff, selectedGarment]);

	const data = useMemo(() => ({
		alterations: {
			openOrders: orders.filter(order => order.garments.some(isProductionActive)).length,
			dueGarments: activeGarments.filter(item => item.dueDate <= new Date().toISOString().slice(0, 10)).length,
			blockedGarments: activeGarments.filter(item => item.status === 'Blocked').length,
			readyForFitting: activeGarments.filter(item => item.status === 'Ready for Fitting').length,
			selectedStatus: selectedGarment?.status ?? garments[0]?.status ?? 'Received',
			garmentRows: rowsForGarments(garments, openGarment),
			activeGarmentRows: rowsForGarments(activeGarments, openGarment),
			capacityRows: database.staff.map(name => ({
				Employee: name,
				'Hours allocated': (activeGarments.filter(item => item.assignedTo === name).reduce((sum, item) => sum + Math.max(0, item.estimatedMinutes - item.actualMinutes), 0) / 60).toFixed(1),
				'Planning target': database.hoursPerDay.toFixed(1),
			})),
			appointmentRows: appointmentRows(
				database.appointments,
				id => {
					const appointment = database.appointments.find(item => item.id === id);
					if (!appointment || appointment.status !== 'Confirmed') return;
					persist({
						...database,
						appointments: database.appointments.map(item => item.id === id ? { ...item, status: 'Cancelled' as const } : item),
					});
				},
				id => {
					const appointment = database.appointments.find(item => item.id === id);
					if (!appointment || appointment.status !== 'Confirmed') return;
					persist({
						...database,
						appointments: database.appointments.map(item => item.id === id ? { ...item, status: 'Completed' as const } : item),
					});
				},
			),
			appointmentAvailabilityRows: appointmentAvailabilityRows(database),
			reportRows: activeGarments.map(item => ({ Ticket: item.order.id, Garment: item.description, 'Estimated labor': item.estimatedMinutes, 'Actual labor': item.actualMinutes, Status: item.status })),
			notificationRows: database.notifications.every(notification => notification.status === 'Reviewed')
				? [{ Type: 'System', Message: 'All fixture notifications have been reviewed.', Status: 'Reviewed' }]
				: database.notifications.map(notification => ({
					Event: notification.event,
					Order: notification.orderId ?? '—',
					Channel: notification.channel,
					Contact: notification.contact,
					Message: notification.message,
					Due: notification.due,
					Status: notification.status,
					Action: notification.status === 'Queued preview'
						? <ActionButton id={`cancel-notification-${notification.id}`} text="Cancel" onClick={() => cancelNotification(notification.id)} />
						: '',
				})),
			customerApprovalStatus: selectedGarment?.order.approval ? `Approved ${new Date(selectedGarment.order.approval.at).toLocaleDateString()}` : 'Approval pending',
			customerRows: orders.map(order => ({
				Ticket: order.id,
				Customer: order.customer,
				Status: order.garments[0]?.status ?? 'No garments',
				'Estimated completion': order.dueDate,
				Balance: `$${order.balance.toFixed(2)}`,
				Approval: order.approval ? 'Approved' : 'Pending',
				'Next action': order.balance > 0 ? 'Payment' : order.approval ? 'Awaiting production' : 'Review estimate',
				Open: <ActionButton id={`customer-${order.id}`} text="Preview" onClick={() => openCustomerPortal(order.id)} />,
			})),
			transactionRows: database.payments.map(payment => ({
				Reference: payment.reference,
				Ticket: payment.orderId,
				Amount: `$${(payment.amount / 100).toFixed(2)}`,
				Tax: `$${(payment.tax / 100).toFixed(2)}`,
				Fee: `$${(payment.fee / 100).toFixed(2)}`,
				Channel: payment.channel,
				Status: payment.amount < 0 ? 'Refund preview' : 'Recorded',
				Action: payment.amount > 0 ? <ActionButton id={`refund-${payment.reference}`} text="Refund preview" onClick={() => refundPayment(payment.reference)} /> : '',
			})),
			accountingRows: orders.map(order => {
				const payments = database.payments.filter(payment => payment.orderId === order.id).reduce((sum, payment) => sum + payment.amount / 100, 0);
				const earned = getOrderRevenue(order);
				return {
					Ticket: order.id,
					Customer: order.customer,
					'Earned revenue': `$${earned.toFixed(2)}`,
					'Payments recorded': `$${payments.toFixed(2)}`,
					Balance: `$${order.balance.toFixed(2)}`,
					Status: order.balance > 0 ? 'Outstanding' : 'Paid',
				};
			}),
			serviceRows: database.catalog.map(service => ({
				Service: service.name, Category: service.category, 'Estimated minutes': service.minutes, Price: `$${service.price.toFixed(2)}`, Status: service.active === false ? 'Inactive' : 'Active',
				Edit: <ActionButton id={`edit-service-${service.name}`} text="Edit" onClick={() => setEditingServiceName(service.name)} />,
				Delete: <ActionButton id={`delete-service-${service.name}`} text="Delete" onClick={() => removeCatalogService(service.name)} />,
			})),
			outstandingBalance: `$${orders.reduce((sum, order) => sum + order.balance, 0).toFixed(2)}`,
			collectedDeposits: `$${(database.payments.reduce((sum, payment) => sum + payment.amount, 0) / 100).toFixed(2)}`,
			estimatedMinutes: garments.reduce((sum, item) => sum + item.estimatedMinutes, 0),
			actualMinutes: garments.reduce((sum, item) => sum + item.actualMinutes, 0),
			laborVariance: garments.reduce((sum, item) => sum + item.actualMinutes - item.estimatedMinutes, 0),
			modeledRevenue: `$${orders.reduce((sum, order) => sum + getOrderRevenue(order), 0).toFixed(2)}`,
			laborCost: `$${(getProfitabilitySummary(database).laborCost).toFixed(2)}`,
			modeledProfit: `$${(getProfitabilitySummary(database).contribution).toFixed(2)}`,
			revenuePerHour: `$${(getProfitabilitySummary(database).revenuePerHour).toFixed(2)}`,
			accountingReviewStatus: database.accounting.day && database.accounting.days[database.accounting.day]?.reviewed ? `Reviewed ${database.accounting.day}` : 'Not reviewed',
			profitabilityTargetMargin: `${database.profitability.targetMargin}%`,
			profitabilityTargetUtilization: `${database.profitability.targetUtilization}%`,
		},
		forms: {
			'alteration-intake': normalizeFormOptions({
				...intakeForm,
				fields: intakeForm.fields.map(field => field.props.name === 'services'
					? {
						...field,
						props: {
							...field.props,
							options: database.catalog.filter(service => service.active !== false).map(service => ({
								value: service.name,
								text: `${service.name} · ${service.minutes} min · $${service.price.toFixed(2)}`,
							})),
						},
					}
					: field),
			}),
			'garment-update': resolvedGarmentUpdateForm,
			'appointment-booking': appointmentForm,
			'payment-preview': {
				...paymentForm,
				fields: paymentForm.fields.map(field => field.props.name === 'orderId'
					? {
						...field,
						component: 'FormSelect',
						props: {
							...field.props,
							options: orders.map(order => ({ value: order.id, label: `${order.id} — ${order.customer}` })),
						},
					}
					: field),
			},
			'accounting-review': accountingForm,
			service: {
				...serviceForm,
				fields: serviceForm.fields.map(field => {
					const selected = database.catalog.find(service => service.name === editingServiceName);
					const values: Record<string, string | number | boolean> = {
						name: selected?.name ?? '',
						category: selected?.category ?? 'Everyday',
						minutes: selected?.minutes ?? 0,
						price: selected?.price ?? 0,
						materialsCost: selected?.materialsCost ?? 0,
						complexityGuidance: selected?.complexityGuidance ?? '',
						garmentCategories: selected?.garmentCategories?.join(', ') ?? '',
						active: selected?.active ?? true,
					};
					const value = values[field.props.name as string];
					return value === undefined
						? field
						: {
							...field,
							props: field.props.type === 'checkbox'
								? { ...field.props, checked: undefined, defaultChecked: Boolean(value) }
								: { ...field.props, value: undefined, defaultValue: value },
						};
				}),
			},
			settings: {
				...settingsForm,
				fields: settingsForm.fields.map(field => {
					const values: Record<string, string | number | boolean> = {
						staff: database.staff.join(', '),
						open: database.settings.businessHours.open,
						close: database.settings.businessHours.close,
						days: database.settings.businessHours.days,
						email: database.settings.notifications.email,
						sms: database.settings.notifications.sms,
						customerUpdates: database.settings.notifications.customerUpdates,
						bufferDays: database.settings.scheduling.bufferDays,
						rushFee: database.settings.scheduling.rushFee,
						pickupReminderDays: database.settings.scheduling.pickupReminderDays,
						hoursPerDay: database.settings.prototype.hoursPerDay,
						targetRevenuePerHour: database.settings.prototype.targetRevenuePerHour,
						directLaborCostPerHour: database.settings.prototype.directLaborCostPerHour,
					};
					const value = values[field.props.name as string];
					return value === undefined
						? field
						: {
							...field,
							props: field.props.type === 'checkbox'
								? { ...field.props, checked: undefined, defaultChecked: Boolean(value) }
								: { ...field.props, value: undefined, defaultValue: value },
						};
				}),
			},
			notification: notificationForm,
			profitability: profitabilityForm,
		},
		selectedGarment: selectedGarment ?? null,
	}), [activeGarments, cancelNotification, database, editingServiceName, garments, openCustomerPortal, openGarment, orders, removeCatalogService, resolvedGarmentUpdateForm, selectedGarment]);

	const handlers = useMemo(() => ({
		resetFixtures,
		createOrder,
		updateGarment,
		createAppointment,
		recordPayment,
		refundPayment,
		reviewAccountingForm,
		acknowledgeNotifications: () => persist({
			...database,
			notifications: markPrototypeNotificationsReviewed(database.notifications),
		}),
		cancelNotification,
		queueNotification,
		approveCustomerPortal,
		requestPortalChange,
		exportAccounting: () => {
			const content = JSON.stringify(database, null, 2);
			const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
			const link = document.createElement('a');
			link.href = url;
			link.download = 'three-muses-prototype-data.json';
			link.click();
			URL.revokeObjectURL(url);
		},
		exportPrototypeData: () => {
			const url = URL.createObjectURL(new Blob([JSON.stringify(database, null, 2)], { type: 'application/json' }));
			const link = document.createElement('a');
			link.href = url;
			link.download = 'three-muses-prototype-data.json';
			link.click();
			URL.revokeObjectURL(url);
		},
		reviewAccounting,
		saveProfitability,
		resetServices: () => {
			persist({ ...database, catalog: alterationServices });
			setEditingServiceName(null);
		},
		saveCatalogService,
		removeCatalogService,
		saveSettings,
	}), [database, resetFixtures, selectedGarment]);

	return <PageDataProvider data={data}>
		<div className="manager-shell">
			<header className="manager-header"><div><p className="eyebrow">THE THREE MUSES OF BLUFFTON</p><h1>Alterations Manager</h1><p className="muted">Production studio · Local prototype v1.0</p></div><span className="prototype-badge">PROTOTYPE MODE</span></header>
			<div className="manager-layout">
				<aside className="manager-nav"><p className="nav-label">Workspace</p>{Object.entries(pageDefinitions).map(([key, definition]) => <Link className={key === pageKey ? 'active' : ''} href={key === 'dashboard' ? '/' : `/${key}`} key={key}>{definition.title}</Link>)}<button className="reset-button" onClick={resetFixtures}>Reset fixture data</button></aside>
				<main className="manager-content"><div className="page-heading"><div><p className="eyebrow">OPERATIONS</p><h2>{page.title}</h2><p className="muted">{page.description}</p></div></div><PageEngine pageData={page} handlers={handlers} /></main>
			</div>
		</div>
	</PageDataProvider>;
}
