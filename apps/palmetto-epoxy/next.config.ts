import type { NextConfig } from "next";
import path from "path";
import { getBaseNextConfig } from '../../shared/configs/next.config.base';

const baseConfig = getBaseNextConfig();
const nextConfig: NextConfig = {
	...baseConfig,
	experimental: {
		...baseConfig.experimental,
		cssChunking: true
	},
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
			{ source: '/about-us', destination: '/about', permanent: true, },
			{ source: '/cart', destination: '/', permanent: true, },
			{ source: '/home', destination: '/', permanent: true, },
			{ source: '/donate', destination: '/', permanent: true, },
			{ source: '/services-5', destination: '/', permanent: true, },
			{ source: '/projects/category/Culture', destination: '/projects', permanent: true, },
			{ source: '/projects/category/Health', destination: '/projects', permanent: true, },
			{ source: '/projects/category/Relationships', destination: '/projects', permanent: true, },
			{ source: '/projects/tag/Jobs', destination: '/projects', permanent: true, },
			{ source: '/projects/the-beauty-vault-salon-june-2024', destination: '/projects/the%20beauty%20vault%20salon%20june%202024', permanent: true, },
			{ source: '/organization', destination: '/about', permanent: true, },
			{ source: '/\\*', destination: '/', permanent: true, },
			{ source: '/&', destination: '/', permanent: true, },
			{ source: '/$', destination: '/', permanent: true, },
			{ source: '/service', destination: '/services', permanent: true, },
			{ source: '/projects/seapines 1', destination: '/projects/seapines-1', permanent: true, },
			{ source: '/projects/summer 2025', destination: '/projects/summer-2025', permanent: true, },
			{ source: '/projects/driveways 2024', destination: '/projects/driveways-2024', permanent: true, },
			{ source: '/projects/glamour shots', destination: '/projects/glamour-shots', permanent: true, },
			{ source: '/projects/one hot mamas bluffton', destination: '/projects/one-hot-mamas-bluffton', permanent: true, },
			{ source: '/projects/pulte homes amenity fixtures may 2024', destination: '/projects/pulte-homes-amenity-fixtures-may-2024', permanent: true, },
			{ source: '/projects/the beauty vault salon june 2024', destination: '/projects/the-beauty-vault-salon-june-2024', permanent: true, },
			{ source: '/projects/garage floors & concrete coatings 2024', destination: '/projects/garage-floors-&-concrete-coatings-2024', permanent: true, },
			{ source: '/projects/garage-floors-&amp;-concrete-coatings-2024', destination: '/projects/garage-floors-&-concrete-coatings-2024', permanent: true, },
			{ source: '/projects/paver sealing 2024', destination: '/projects/paver-sealing-2024', permanent: true, },
		];
	},
};

export default nextConfig;
