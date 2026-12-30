export type PageKey = 'dashboard' | 'intake' | 'order' | 'orders' | 'garments' | 'garment' | 'calendar' | 'appointments' | 'customer-portal' | 'notifications' | 'square-payments' | 'accounting' | 'profitability' | 'service-catalog' | 'reports-settings' | 'settings';
export type PageDefinition = {
	title?: string;
	description?: string;
	components: Array<{
		component: string;
		props?: Record<string, unknown>;
		children?: Array<{
			component: string;
			props?: Record<string, unknown>;
			children?: Array<unknown>;
		}>;
	}>;
};
export type OrderStatus = 'Received' | 'Scheduled' | 'Assigned' | 'In Progress' | 'Ready for Fitting' | 'Fitting Scheduled' | 'Final Adjustments' | 'Quality Control' | 'Ready for Pickup' | 'Completed' | 'Picked Up' | 'Blocked' | 'Rework' | 'Cancelled';
export interface ServiceLineItem {
	name: string;
	minutes: number;
	price: number;
}

export interface Garment {
	id: string;
	description: string;
	category: string;
	services: string[];
	lineItems?: ServiceLineItem[];
	status: OrderStatus;
	assignedTo: string;
	rack: string;
	dueDate: string;
	notes: string;
	customerInstructions?: string;
	estimatedMinutes: number;
	actualMinutes: number;
	measurements?: string;
	requestedDate?: string;
	eventDate?: string;
	complexityMultiplier?: number;
	quotedPrice?: number;
	paidToDate?: number;
	materialsCost?: number;
	photoName?: string;
	brand?: string;
	color?: string;
	condition?: string;
	identifyingDetails?: string;
	fittingRequired?: boolean;
	nextAction?: string;
	statusHistory?: Array<{ status: OrderStatus; at: string; note?: string }>;
	timerStartedAt?: string;
}

export interface AlterationOrder {
	id: string;
	customer: string;
	phone: string;
	email: string;
	receivedDate: string;
	dueDate: string;
	priority: 'Standard' | 'Rush';
	balance: number;
	eventDate?: string;
	pickupPreference?: string;
	communicationPreference?: string[];
	customerId?: string;
	squareCustomerId?: string;
	squareOrderId?: string;
	squarePaymentId?: string;
	approval?: { name: string; at: string };
	createdAt?: string;
	garments: Garment[];
}
