import type { NextConfig } from "next";
import path from "path";
import { getBaseNextConfig } from '../../shared/configs/next.config.base';

const baseConfig = getBaseNextConfig();
const nextConfig: NextConfig = {
	...baseConfig,
	allowedDevOrigins: [
		'192.168.42.185'
	],
	webpack: (config: any, options: any) => {
		config = baseConfig.webpack?.(config, options) ?? config;
		if (!config.resolve) config.resolve = {};
		if (!config.resolve.alias) config.resolve.alias = {};
		config.resolve.alias['@'] = path.resolve(__dirname, 'src');
		return config;
	},
	async redirects() {
		return [
			{
				source: '/:path(.*)&authuser=2',
				destination: '/:path',
				permanent: true,
			},
			{ source: '/index.php/about-us/request-services', destination: '/contact', permanent: true, },
			{ source: '/quote', destination: '/contact', permanent: true, },
			{ source: '/&', destination: '/', permanent: true, },
			{ source: '/$', destination: '/', permanent: true, },
		];
	},
};

export default nextConfig;
