'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { PageDataProvider, PageEngine } from '@pixelated-tech/components/adminclient';
import GlobalSearch from '@/app/elements/global-search';
import modalsPage from '@/app/data/pages/modals.json';
import orderIntakeForm from '@/app/data/forms/order-intake.json';
import garmentIntakeForm from '@/app/data/forms/garment-intake.json';
import garmentUpdateForm from '@/app/data/forms/garment-update.json';
import { alterationServices, seedOrders } from './fixture-data';
import type { AlterationOrder, Garment, PageDefinition, PageKey, ServiceLineItem } from './page-types';

type DemoRole = 'Owner/manager' | 'Counter/intake staff' | 'Seamstress';
type PendingOrder = { order: AlterationOrder; matchedCustomer: AlterationOrder };

const demoRoles: DemoRole[] = ['Owner/manager', 'Counter/intake staff', 'Seamstress'];
const storageKey = 'threemuses-alterations-orders';

function normalizedPhone(value: string) {
	return value.trim().replace(/\D/g, '');
}

function normalizedText(value: string) {
	return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function customerId(order: AlterationOrder) {
	return order.customerId ?? `CUS-${order.id}`;
}

function getServiceLineItems(selectedServices: string[], complexityMultiplier: number): ServiceLineItem[] {
	return selectedServices.flatMap(serviceName => {
		const service = alterationServices.find(item => item.name === serviceName);
		return service
			? [{ name: service.name, minutes: Math.ceil(service.minutes * complexityMultiplier), price: service.price * complexityMultiplier }]
			: [];
	});
}

export function getOrderRows(orders: AlterationOrder[], searchQuery = ''): Array<Record<string, ReactNode | string>> {
	const query = normalizedText(searchQuery);
	return orders.map(order => ({
		order,
		searchable: normalizedText([
			order.customer,
			order.phone,
			order.email,
			order.id,
			...order.garments.flatMap(garment => [
				garment.id,
				garment.description,
				garment.rack,
				garment.status,
				garment.assignedTo,
			]),
		].join(' ')),
	})).filter(row => !query || row.searchable.includes(query)).map(({ order }) => ({
		Customer: order.customer,
		Order: order.id,
		Garments: order.garments.length,
		Priority: order.priority,
		'Due Date': order.dueDate,
		Balance: `$${order.balance.toFixed(2)}`,
	}));
}

export function getGarmentRows(orders: AlterationOrder[], searchQuery = '', productionOnly = false): Array<Record<string, ReactNode | string>> {
	const query = normalizedText(searchQuery);
	return orders.flatMap(order => order.garments.map(garment => ({ order, garment }))).filter(({ order, garment }) => {
		const searchable = normalizedText([
			order.customer,
			order.phone,
			order.email,
			order.id,
			garment.id,
			garment.description,
			garment.rack,
			garment.status,
			garment.assignedTo,
		].join(' '));
		const active = !['Completed', 'Picked Up', 'Cancelled'].includes(garment.status);
		return (!query || searchable.includes(query)) && (!productionOnly || active);
	}).map(({ order, garment }) => ({
		Customer: order.customer,
		Order: order.id,
		Garment: garment.description,
		Status: garment.status,
		'Assigned To': garment.assignedTo || 'Unassigned',
		Rack: garment.rack || 'Unassigned',
		'Due Date': garment.dueDate,
		'Garment ID': garment.id,
	}));
}

export default function AlterationsRuntime({ pageKey, pageDefinitions }: {
	pageKey: PageKey;
	pageDefinitions: Partial<Record<PageKey, PageDefinition>>;
}) {
	const pathname = usePathname();
	const router = useRouter();
	const pathSegments = pathname.split('/').filter(Boolean);
	const requestedResourceId = pathSegments[1];
	const requestedOrderId = pathSegments[0] === 'order' ? requestedResourceId : undefined;
	const requestedGarmentId = pathSegments[0] === 'garment' ? requestedResourceId : undefined;
	const [orders, setOrders] = useState(seedOrders);
	const [storageReady, setStorageReady] = useState(false);
	const [pendingOrder, setPendingOrder] = useState<PendingOrder>();
	const [resetRequested, setResetRequested] = useState(false);
	const [demoRoleIndex, setDemoRoleIndex] = useState(0);
	const [editingGarmentId, setEditingGarmentId] = useState('');
	const [garmentModalOpen, setGarmentModalOpen] = useState(false);
	const [orderModalOpen, setOrderModalOpen] = useState(false);
	const [searchQuery, setSearchQuery] = useState('');
	const selectedGarmentId = requestedGarmentId || orders[0]?.garments[0]?.id;
	const selectedGarment = orders.flatMap(order => order.garments).find(garment => garment.id === selectedGarmentId);
	const selectedOrder = orders.find(order => order.garments.some(garment => garment.id === selectedGarmentId));
	const activeOrderId = requestedOrderId;
	const activeOrder = orders.find(order => order.id === activeOrderId);
	const editingGarment = activeOrder?.garments.find(garment => garment.id === editingGarmentId);

	useEffect(() => {
		const storedOrders = window.localStorage.getItem(storageKey);
		if (storedOrders) {
			try {
				const parsedOrders = JSON.parse(storedOrders);
				if (Array.isArray(parsedOrders)) setOrders(parsedOrders);
			} catch (error) {
				console.error('Unable to restore alterations orders from browser storage.', error);
			}
		}
		setStorageReady(true);
	}, []);

	useEffect(() => {
		if (storageReady) window.localStorage.setItem(storageKey, JSON.stringify(orders));
	}, [orders, storageReady]);

	const data = useMemo(() => {
		const garments = orders.flatMap(order => order.garments);
		const activeOrderRows = activeOrder?.garments.map(garment => ({
			Garment: garment.description,
			'Garment ID': garment.id,
			Category: garment.category,
			Status: garment.status,
			'Due Date': garment.dueDate,
			'Assigned To': garment.assignedTo || 'Unassigned',
		})) ?? [];
		return {
			alterations: {
				openOrders: orders.length,
				dueGarments: garments.filter(garment => garment.status !== 'Completed').length,
				blockedGarments: garments.filter(garment => garment.status === 'Blocked').length,
				readyForFitting: garments.filter(garment => garment.status === 'Ready for Fitting').length,
				activeGarmentRows: getGarmentRows(orders, searchQuery, true).slice(0, 6),
				garmentRows: getGarmentRows(orders, searchQuery),
				orderRows: getOrderRows(orders, searchQuery),
				searchQuery,
				selectedStatus: selectedGarment?.status ?? 'Received',
				selectedGarmentDescription: selectedGarment?.description ?? 'No garment selected',
				selectedGarmentCustomer: selectedOrder?.customer ?? '',
				selectedGarmentServices: selectedGarment?.services.join(', ') || 'No services selected',
				selectedOrderId: selectedOrder?.id ?? '',
				selectedQrValue: selectedGarment ? `threemuses:garment:${selectedGarment.id}` : '',
				selectedHistoryRows: (selectedGarment?.statusHistory ?? []).map(entry => ({
					Status: entry.status,
					'Changed At': new Date(entry.at).toLocaleString(),
					Note: entry.note ?? '',
				})),
				demoRole: demoRoles[demoRoleIndex],
				activeOrderTitle: activeOrder ? `Order ID: ${activeOrder.id}` : 'Order ID: —',
				activeOrderSubtitle: activeOrder ? `Client: ${activeOrder.customer}` : 'Client: —',
				activeOrderDetails: activeOrder ? [
					<Fragment key="phone">Phone: {activeOrder.phone || 'Not provided'}<br /></Fragment>,
					<Fragment key="email">Email: {activeOrder.email || 'Not provided'}<br /></Fragment>,
					<Fragment key="received-date">Received date: {activeOrder.receivedDate || 'Not provided'}<br /></Fragment>,
					<Fragment key="due-date">Due date: {activeOrder.dueDate || 'Not scheduled'}<br /></Fragment>,
					<Fragment key="priority">Priority: {activeOrder.priority}<br /></Fragment>,
					<Fragment key="event-date">Event date: {activeOrder.eventDate || 'Not provided'}<br /></Fragment>,
					<Fragment key="pickup-preference">Pickup preference: {activeOrder.pickupPreference || 'Not provided'}<br /></Fragment>,
					<Fragment key="communication-preference">Communication preference: {(Array.isArray(activeOrder.communicationPreference) ? activeOrder.communicationPreference : activeOrder.communicationPreference ? [activeOrder.communicationPreference] : []).join(', ') || 'Not provided'}<br /></Fragment>,
					<Fragment key="garments">Garments: {activeOrder.garments.length}<br /></Fragment>,
					<Fragment key="balance">Balance: ${activeOrder.balance.toFixed(2)}<br /></Fragment>,
				] : 'Open an order to manage its garments.',
				activeOrderGarmentRows: activeOrderRows,
				garmentModalTitle: editingGarment ? `Edit ${editingGarment.description}` : 'New garment',
				orderModalOpen,
				garmentModalOpen,
				pendingOrderOpen: Boolean(pendingOrder),
				resetRequested,
				pendingCustomerMessage: pendingOrder
					? `${pendingOrder.matchedCustomer.customer} already has a record matching this customer's contact information.`
					: '',
				orderFieldValues: activeOrder ? {
					...activeOrder,
					communicationPreference: activeOrder.communicationPreference ?? [],
				} : {},
				garmentFieldValues: (editingGarment ?? selectedGarment ?? {}) as Record<string, unknown>,
			},
			forms: {
				'order-intake': orderIntakeForm,
				'garment-intake': garmentIntakeForm,
				'garment-update': garmentUpdateForm,
			},
		};
	}, [activeOrder, demoRoleIndex, editingGarment, garmentModalOpen, orderModalOpen, orders, pendingOrder, resetRequested, searchQuery, selectedGarment, selectedGarmentId]);

	const handlers = useMemo(() => ({
		resetFixtures: () => setResetRequested(true),
		openOrderEditor: () => setOrderModalOpen(true),
		closeOrderModal: () => setOrderModalOpen(false),
		closeGarmentModal: () => {
			setEditingGarmentId('');
			setGarmentModalOpen(false);
		},
		closePendingOrder: () => setPendingOrder(undefined),
		closeResetFixtures: () => setResetRequested(false),
		confirmResetFixtures: () => {
			setOrders(seedOrders);
			window.localStorage.removeItem(storageKey);
			setResetRequested(false);
		},
		cycleDemoRole: () => setDemoRoleIndex(current => (current + 1) % demoRoles.length),
		saveOrder: (event: FormEvent) => {
			event.preventDefault();
			const values = new FormData((event.currentTarget instanceof HTMLFormElement ? event.currentTarget : event.target) as HTMLFormElement);
			const order: AlterationOrder = {
				customer: String(values.get('customer') ?? ''),
				phone: String(values.get('phone') ?? ''),
				email: String(values.get('email') ?? ''),
				receivedDate: String(values.get('receivedDate') ?? ''),
				dueDate: String(values.get('dueDate') ?? ''),
				priority: String(values.get('priority') ?? '') === 'Rush' ? 'Rush' : 'Standard',
				eventDate: String(values.get('eventDate') ?? ''),
				pickupPreference: String(values.get('pickupPreference') ?? ''),
				communicationPreference: values.getAll('communicationPreference').map(String),
				id: `ALT-${Date.now()}`,
				customerId: `CUS-${Date.now()}`,
				balance: 0,
				createdAt: new Date().toISOString(),
				garments: [],
			};
			const matchedCustomer = orders.find(existingOrder => (
				(normalizedText(existingOrder.customer) === normalizedText(order.customer))
				|| (order.phone && normalizedPhone(existingOrder.phone) === normalizedPhone(order.phone))
				|| (order.email && existingOrder.email.trim().toLowerCase() === order.email.trim().toLowerCase())
			));
			if (matchedCustomer) {
				setPendingOrder({ order: { ...order, customerId: customerId(matchedCustomer) }, matchedCustomer });
				return;
			}
			setOrders(current => [...current, order]);
			router.replace(`/order/${encodeURIComponent(order.id)}`);
		},
		useExistingCustomer: () => {
			if (pendingOrder) handlers.confirmPendingOrder(true);
		},
		createNewCustomer: () => {
			if (pendingOrder) handlers.confirmPendingOrder(false);
		},
		openOrderRow: (row: Record<string, ReactNode | string>) => {
			router.push(`/order/${encodeURIComponent(String(row.Order))}`);
		},
		openGarmentRow: (row: Record<string, ReactNode | string>) => {
			router.push(`/garment/${encodeURIComponent(String(row['Garment ID']))}`);
		},
		editGarmentRow: (row: Record<string, ReactNode | string>) => {
			setEditingGarmentId(String(row['Garment ID']));
			setGarmentModalOpen(true);
		},
		removeGarment: (row: Record<string, ReactNode | string>) => {
			const garmentId = String(row['Garment ID']);
			if (!activeOrder) return;
			setOrders(current => current.map(order => order.id !== activeOrder.id
				? order
				: {
					...order,
					balance: order.balance - ((order.garments.find(garment => garment.id === garmentId)?.quotedPrice ?? 0) - (order.garments.find(garment => garment.id === garmentId)?.paidToDate ?? 0)),
					garments: order.garments.filter(garment => garment.id !== garmentId),
				}));
		},
		confirmPendingOrder: (useExistingCustomer: boolean) => {
			if (!pendingOrder) return;
			const order = useExistingCustomer
				? { ...pendingOrder.order, customerId: customerId(pendingOrder.matchedCustomer) }
				: pendingOrder.order;
			setOrders(current => [...current, order]);
			setPendingOrder(undefined);
			router.replace(`/order/${encodeURIComponent(order.id)}`);
		},
		updateOrder: (event: FormEvent) => {
			event.preventDefault();
			if (!activeOrder) return;
			const values = new FormData((event.currentTarget instanceof HTMLFormElement ? event.currentTarget : event.target) as HTMLFormElement);
			const communicationPreference = values.getAll('communicationPreference').map(String);
			setOrders(current => current.map(order => order.id !== activeOrder.id
				? order
				: {
					...order,
					customer: String(values.get('customer') ?? order.customer),
					phone: String(values.get('phone') ?? order.phone),
					email: String(values.get('email') ?? order.email),
					receivedDate: String(values.get('receivedDate') ?? order.receivedDate),
					dueDate: String(values.get('dueDate') ?? order.dueDate),
					priority: String(values.get('priority') ?? order.priority) === 'Rush' ? 'Rush' : 'Standard',
					eventDate: String(values.get('eventDate') ?? order.eventDate ?? ''),
					pickupPreference: String(values.get('pickupPreference') ?? order.pickupPreference ?? ''),
					communicationPreference: values.has('communicationPreference') ? communicationPreference : order.communicationPreference ?? [],
				}));
			setOrderModalOpen(false);
		},
		newGarment: () => {
			setEditingGarmentId('');
			setGarmentModalOpen(true);
		},
		saveGarment: (event: FormEvent) => {
			event.preventDefault();
			if (!activeOrder) return;
			const values = new FormData((event.currentTarget instanceof HTMLFormElement ? event.currentTarget : event.target) as HTMLFormElement);
			const selectedServices = values.getAll('services').map(String);
			const parsedComplexityMultiplier = Number(values.get('complexityMultiplier'));
			const complexityMultiplier = Number.isFinite(parsedComplexityMultiplier) ? parsedComplexityMultiplier : 1;
			const lineItems = getServiceLineItems(selectedServices, complexityMultiplier);
			const status = String(values.get('status') ?? 'Received') as Garment['status'];
			const id = editingGarment?.id || `GAR-${Date.now()}`;
			const garment: Garment = {
				id,
				description: String(values.get('description') ?? ''),
				category: String(values.get('category') ?? 'Everyday'),
				services: selectedServices,
				lineItems,
				status,
				assignedTo: String(values.get('assignedTo') ?? ''),
				rack: String(values.get('rack') ?? ''),
				dueDate: String(values.get('dueDate') ?? activeOrder.dueDate),
				notes: String(values.get('notes') ?? ''),
				customerInstructions: String(values.get('customerInstructions') ?? ''),
				measurements: String(values.get('measurements') ?? ''),
				requestedDate: String(values.get('requestedDate') ?? ''),
				estimatedMinutes: Math.ceil(lineItems.reduce((total, item) => total + item.minutes, 0)),
				actualMinutes: Number(values.get('actualMinutes') ?? 0),
				brand: String(values.get('brand') ?? ''),
				color: String(values.get('color') ?? ''),
				condition: String(values.get('condition') ?? ''),
				identifyingDetails: String(values.get('identifyingDetails') ?? ''),
				fittingRequired: values.get('fittingRequired') === 'on',
				nextAction: String(values.get('nextAction') ?? ''),
				eventDate: String(values.get('eventDate') ?? ''),
				complexityMultiplier,
				quotedPrice: Number(values.get('quotedPrice') ?? lineItems.reduce((total, item) => total + item.price, 0)),
				paidToDate: Number(values.get('paidToDate') ?? 0),
				materialsCost: Number(values.get('materialsCost') ?? 0),
				statusHistory: editingGarment?.statusHistory ?? [{
					status,
					at: new Date().toISOString(),
					note: 'Garment added to order',
				}],
			};
			setOrders(current => current.map(order => {
				if (order.id !== activeOrder.id) return order;
				const previousAmount = editingGarment ? (editingGarment.quotedPrice ?? 0) - (editingGarment.paidToDate ?? 0) : 0;
				const nextAmount = (garment.quotedPrice ?? 0) - (garment.paidToDate ?? 0);
				return {
					...order,
					balance: order.balance - previousAmount + nextAmount,
					garments: editingGarment ? order.garments.map(item => item.id === id ? garment : item) : [...order.garments, garment],
				};
			}));
			setEditingGarmentId('');
			setGarmentModalOpen(false);
		},
		backToOrders: () => router.push('/orders'),
		openParentOrder: () => {
			if (selectedOrder) router.push(`/order/${encodeURIComponent(selectedOrder.id)}`);
		},
		printGarmentLabel: () => window.print(),
		updateGarment: (event: FormEvent) => {
			event.preventDefault();
			const values = new FormData((event.currentTarget instanceof HTMLFormElement ? event.currentTarget : event.target) as HTMLFormElement);
			setOrders(current => current.map(order => ({
				...order,
				garments: order.garments.map(garment => {
					if (garment.id !== selectedGarmentId) return garment;
					const selectedServices = values.getAll('services').map(String);
					const servicesSubmitted = values.has('services');
					const parsedComplexityMultiplier = Number(values.get('complexityMultiplier'));
					const complexityMultiplier = Number.isFinite(parsedComplexityMultiplier) ? parsedComplexityMultiplier : garment.complexityMultiplier ?? 1;
					const lineItems = getServiceLineItems(selectedServices, complexityMultiplier);
					const nextGarment = {
						...garment,
						description: String(values.get('description') ?? garment.description),
						category: String(values.get('category') ?? garment.category),
						services: servicesSubmitted ? selectedServices : garment.services,
						lineItems: servicesSubmitted && lineItems.length > 0 ? lineItems : garment.lineItems,
						status: String(values.get('status') ?? garment.status) as Garment['status'],
						assignedTo: String(values.get('assignedTo') ?? garment.assignedTo),
						rack: String(values.get('rack') ?? garment.rack),
						dueDate: String(values.get('dueDate') ?? garment.dueDate),
						customerInstructions: String(values.get('customerInstructions') ?? garment.customerInstructions ?? ''),
						measurements: String(values.get('measurements') ?? garment.measurements ?? ''),
						notes: String(values.get('notes') ?? garment.notes),
						brand: String(values.get('brand') ?? garment.brand ?? ''),
						color: String(values.get('color') ?? garment.color ?? ''),
						condition: String(values.get('condition') ?? garment.condition ?? ''),
						identifyingDetails: String(values.get('identifyingDetails') ?? garment.identifyingDetails ?? ''),
						actualMinutes: Number(values.get('actualMinutes') ?? garment.actualMinutes),
						nextAction: String(values.get('nextAction') ?? garment.nextAction ?? ''),
						requestedDate: String(values.get('requestedDate') ?? garment.requestedDate ?? ''),
						fittingRequired: values.has('fittingRequired') ? values.get('fittingRequired') === 'on' : garment.fittingRequired,
						complexityMultiplier,
					};
					const changes = [
						nextGarment.status !== garment.status ? `Status: ${garment.status} → ${nextGarment.status}` : '',
						nextGarment.assignedTo !== garment.assignedTo ? `Assigned to: ${nextGarment.assignedTo || 'Unassigned'}` : '',
						nextGarment.rack !== garment.rack ? `Rack: ${nextGarment.rack || 'Unassigned'}` : '',
						nextGarment.dueDate !== garment.dueDate ? `Due date: ${nextGarment.dueDate || 'Unscheduled'}` : '',
						nextGarment.description !== garment.description ? 'Garment details updated' : '',
						nextGarment.customerInstructions !== (garment.customerInstructions ?? '') ? 'Customer instructions updated' : '',
						nextGarment.measurements !== (garment.measurements ?? '') ? 'Measurements updated' : '',
						nextGarment.notes !== garment.notes ? 'Production notes updated' : '',
						JSON.stringify(nextGarment.services) !== JSON.stringify(garment.services) ? 'Requested services updated' : '',
					].filter(Boolean);
					return changes.length > 0
						? { ...nextGarment, statusHistory: [...(garment.statusHistory ?? []), { status: nextGarment.status, at: new Date().toISOString(), note: changes.join('; ') }] }
						: nextGarment;
				}),
			})));
		},
	}), [activeOrder, editingGarment, orders, pendingOrder, router, selectedGarmentId, selectedOrder]);

	return (
		<>
			<GlobalSearch
				query={searchQuery}
				onSearch={setSearchQuery}
				onClear={() => setSearchQuery('')}
			/>
			<PageDataProvider data={data}>
				<PageEngine
					key={`${pageKey}-${selectedGarmentId ?? 'none'}-${storageReady}-${garmentModalOpen}-${orderModalOpen}-${editingGarmentId}`}
					pageData={pageDefinitions[pageKey] ?? pageDefinitions.dashboard!}
					handlers={handlers}
				/>
				<PageEngine pageData={modalsPage} handlers={handlers} />
			</PageDataProvider>
		</>
	);
}
