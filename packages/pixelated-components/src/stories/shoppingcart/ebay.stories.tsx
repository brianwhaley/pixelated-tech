import React from 'react';
import { EbayRateLimitsVisualizer } from '@/components/shoppingcart/ebay.components';
import { pixelatedConfig } from '../../test/test-data';

const githubToken = pixelatedConfig.integrations?.github?.token;

export default {
	title: 'ShoppingCart/eBay Rate Limits Visualizer',
	component: EbayRateLimitsVisualizer,
	argTypes: {
		token: { control: 'text' },
	},
	args: {
		token: githubToken,
	},
};

export const RateLimits: any = (args: any) => (
	<EbayRateLimitsVisualizer 
		token={args.token} 
		apiProps={{ ...args.apiProps }} 
	/>
);
RateLimits.storyName = 'Ebay Rate Limits Visualizer';
