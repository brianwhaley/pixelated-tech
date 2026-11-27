import type { NextConfig } from "next";
import path from "path";
import { getBaseNextConfig } from '../../shared/configs/next.config.base';

const baseConfig = getBaseNextConfig();
const nextConfig: NextConfig = {
	...baseConfig,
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
			{ source: '/category/:path*', destination: '/blog', permanent: true, },
			{ source: '/organization', destination: '/about-us', permanent: true, },
			{ source: '/home', destination: '/', permanent: true, },
			{ source: '/\\*', destination: '/', permanent: true, },
			{ source: '/&', destination: '/', permanent: true, },
			{ source: '/$', destination: '/', permanent: true, },
			{ source: '/portfolio', destination: '/gallery', permanent: true, },
			{ source: '/the-power-of-words-storytelling-and-more/', destination: '/blog', permanent: true, },
			{ source: '/connecting-with-readers-through-shared-stories/', destination: '/blog', permanent: true, },
			{ source: '/the-art-of-sharing-experiences/', destination: '/blog', permanent: true, },
			{ source: '/adventures-in-blogging-my-personal-journey/', destination: '/blog', permanent: true, },
		];
	},
};

export default nextConfig;
