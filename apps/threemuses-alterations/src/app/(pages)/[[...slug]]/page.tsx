/* eslint-disable pixelated/enforce-single-h1 */
import { notFound } from 'next/navigation';
import AlterationsWorkspace from '@/app/alterations/alterations-workspace';
import type { PageKey } from '@/app/alterations/page-types';

const routePageKeys: Record<string, PageKey> = {
	'': 'dashboard',
	intake: 'intake',
	'alteration-intake': 'intake',
	orders: 'orders',
	'garment-detail': 'garment-detail',
	calendar: 'calendar',
	appointments: 'appointments',
	'customer-portal': 'customer-portal',
	notifications: 'notifications',
	'square-payments': 'square-payments',
	accounting: 'accounting',
	profitability: 'profitability',
	'service-catalog': 'service-catalog',
	'reports-settings': 'reports-settings',
	settings: 'settings',
};

export default async function AlterationsPage({ params }: { params: Promise<{ slug?: string[] }> }) {
	const { slug = [] } = await params;
	const pageKey = routePageKeys[slug.join('/')];
	if (!pageKey) notFound();
	return <AlterationsWorkspace pageKey={pageKey} />;
}
