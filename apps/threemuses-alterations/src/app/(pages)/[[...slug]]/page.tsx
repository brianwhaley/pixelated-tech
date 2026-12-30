/* eslint-disable pixelated/enforce-single-h1 */
import { notFound } from 'next/navigation';
import AlterationsRuntime from '@/app/alterations/alterations-runtime';
import dashboardPage from '@/app/data/pages/dashboard.json';
import intakePage from '@/app/data/pages/intake.json';
import orderPage from '@/app/data/pages/order.json';
import ordersPage from '@/app/data/pages/orders.json';
import garmentsPage from '@/app/data/pages/garments.json';
import garmentPage from '@/app/data/pages/garment.json';
import type { PageDefinition, PageKey } from '@/app/alterations/page-types';

const pageDefinitions: Partial<Record<PageKey, PageDefinition>> = {
	dashboard: dashboardPage,
	intake: intakePage,
	order: orderPage,
	orders: ordersPage,
	garments: garmentsPage,
	garment: garmentPage,
};

export default async function AlterationsPage({ params }: {
	params: Promise<{ slug?: string[] }>;
}) {
	const { slug = [] } = await params;
	const pageKey = (slug[0] || 'dashboard') as PageKey;
	const requiresResourceId = pageKey === 'order' || pageKey === 'garment';
	const validPathShape = requiresResourceId ? slug.length === 2 : slug.length <= 1;
	if (!validPathShape || !pageDefinitions[pageKey]) notFound();
	return <AlterationsRuntime pageKey={pageKey} pageDefinitions={pageDefinitions} />;
}
