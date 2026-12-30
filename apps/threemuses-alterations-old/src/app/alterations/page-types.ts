export type PageKey = 'dashboard' | 'intake' | 'orders' | 'garment-detail' | 'calendar' | 'appointments' | 'customer-portal' | 'notifications' | 'square-payments' | 'accounting' | 'profitability' | 'service-catalog' | 'reports-settings' | 'settings';
export type OrderStatus = 'Received' | 'Scheduled' | 'Assigned' | 'In Progress' | 'Ready for Fitting' | 'Fitting Scheduled' | 'Final Adjustments' | 'Quality Control' | 'Ready for Pickup' | 'Completed' | 'Picked Up' | 'Blocked' | 'Rework' | 'Cancelled';

export interface Garment {
	id: string;
	description: string;
	category: string;
	services: string[];
	status: OrderStatus;
	assignedTo: string;
	rack: string;
	dueDate: string;
	notes: string;
	estimatedMinutes: number;
	actualMinutes: number;
	measurements?: string;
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
	customerId?: string;
	approval?: { name: string; at: string };
	createdAt?: string;
	garments: Garment[];
}
