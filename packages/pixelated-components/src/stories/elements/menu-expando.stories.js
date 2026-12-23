import React from 'react';
import { MenuExpando } from '@/components/elements/menu-expando';
import '@/css/pixelated.global.css';

const allRoutes = [];

export default {
	title: 'General/Menu',
	component: MenuExpando
};

export const Menu_Expando = {
	render: () => (
		<div style={{ position: 'relative', height: '500px', border: '1px solid #ccc', padding: '20px' }}>
			<MenuExpando menuItems={allRoutes} />
		</div>
	),
};
