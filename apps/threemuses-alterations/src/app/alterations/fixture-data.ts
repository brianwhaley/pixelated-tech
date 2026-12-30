import type { AlterationOrder } from './page-types';
type ServiceDefinition = {
	name: string;
	category: string;
	minutes: number;
	price: number;
	materialsCost?: number;
	active?: boolean;
	garmentCategories?: string[];
};

export const seedOrders: AlterationOrder[] = [
	{
		id: 'ALT-1001', customer: 'Morgan Ellis', phone: '(843) 555-0101', email: 'morgan@example.test',
		receivedDate: '2026-12-10', dueDate: '2026-12-18', priority: 'Rush', balance: 85,
		garments: [
			{ id: 'GAR-1001-A', description: 'Navy formal gown', category: 'Formalwear', services: ['Formal gown hem', 'Shorten straps'], status: 'Ready for Fitting', assignedTo: 'Aimee Crsn', rack: 'F-12', dueDate: '2026-12-18', notes: '', customerInstructions: 'Confirm hem length at fitting. Customer event is December 20.', estimatedMinutes: 75, actualMinutes: 60, quotedPrice: 90 },
			{ id: 'GAR-1001-B', description: 'Black evening jacket', category: 'Formalwear', services: ['Suit jacket sleeves'], status: 'In Progress', assignedTo: 'Katie Coupland', rack: 'F-13', dueDate: '2026-12-18', notes: 'Match sleeve buttons after shortening.', customerInstructions: '', estimatedMinutes: 60, actualMinutes: 30, quotedPrice: 75 },
		],
	},
	{
		id: 'ALT-1002', customer: 'Jamie Rivera', phone: '(843) 555-0102', email: 'jamie@example.test',
		receivedDate: '2026-12-08', dueDate: '2026-12-16', priority: 'Standard', balance: 35,
		garments: [{ id: 'GAR-1002-A', description: 'Denim jeans', category: 'Everyday', services: ['Original jeans hem'], status: 'Blocked', assignedTo: 'Courtney Boches', rack: 'B-04', dueDate: '2026-12-16', notes: '', customerInstructions: 'Need customer confirmation on original hem preference.', estimatedMinutes: 30, actualMinutes: 10, quotedPrice: 35 }],
	},
	{
		id: 'ALT-1003', customer: 'Taylor Brooks', phone: '(843) 555-0103', email: 'taylor@example.test',
		receivedDate: '2026-12-05', dueDate: '2026-12-20', priority: 'Standard', balance: 0,
		garments: [{ id: 'GAR-1003-A', description: 'Bridal gown', category: 'Bridal', services: ['Bridal hem', 'Bridal bustle'], status: 'Quality Control', assignedTo: 'Wendy Helms', rack: 'BR-02', dueDate: '2026-12-20', notes: 'Verify bustle points against fitting notes.', customerInstructions: '', estimatedMinutes: 270, actualMinutes: 240, quotedPrice: 350 }],
	},
];

export const staff = ['Aimee Crsn', 'Courtney Boches', 'Kathie Nolte', 'Katie Coupland', 'Wendy Helms'];

export const alterationServices: ServiceDefinition[] = [
	{ name: 'Pants hem', category: 'Everyday', minutes: 20, price: 22, materialsCost: 0, active: true, garmentCategories: ['Everyday'] },
	{ name: 'Original jeans hem', category: 'Everyday', minutes: 30, price: 35, materialsCost: 0, active: true, garmentCategories: ['Everyday'] },
	{ name: 'Waist adjustment', category: 'Everyday', minutes: 45, price: 50 },
	{ name: 'Zipper replacement', category: 'Everyday', minutes: 45, price: 55 },
	{ name: 'Suit jacket sleeves', category: 'Formalwear', minutes: 60, price: 75 },
	{ name: 'Suit jacket body', category: 'Formalwear', minutes: 90, price: 105 },
	{ name: 'Formal gown hem', category: 'Formalwear', minutes: 45, price: 55 },
	{ name: 'Additional gown layer', category: 'Formalwear', minutes: 30, price: 35 },
	{ name: 'Shorten straps', category: 'Formalwear', minutes: 30, price: 35 },
	{ name: 'Bodice adjustment', category: 'Formalwear', minutes: 90, price: 105 },
	{ name: 'Bridal hem', category: 'Bridal', minutes: 180, price: 225 },
	{ name: 'Bridal bustle', category: 'Bridal', minutes: 90, price: 125 },
	{ name: 'Bridal bodice', category: 'Bridal', minutes: 180, price: 225 },
	{ name: 'Dance costume resizing', category: 'Bridal', minutes: 90, price: 105 },
	{ name: 'Seam repair', category: 'Everyday', minutes: 15, price: 18 },
];
