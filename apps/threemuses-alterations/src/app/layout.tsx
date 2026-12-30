import { PageMetaTags, PixelatedServerConfigProvider, VisualDesignStyles } from '@pixelated-tech/components/server';
import Footer from '@/app/elements/footer';
import Header from '@/app/elements/header';
import Nav from '@/app/elements/nav';
import LayoutClient from '@/app/elements/layout-client';
import '@pixelated-tech/components/css/pixelated.global.css';
import '@pixelated-tech/components/css/pixelated.grid.scss';
import './styles/globals.css';

export default function RootLayout({ children }: Readonly<{ children: React.ReactElement }>) {
	return (
		<html lang="en">
			<LayoutClient />
			<head>
				<PixelatedServerConfigProvider>
					<PageMetaTags />
					<VisualDesignStyles />
				</PixelatedServerConfigProvider>
			</head>
			<body>
				<PixelatedServerConfigProvider>
					<Header />
					<Nav />
					{children}
					<Footer />
				</PixelatedServerConfigProvider>
			</body>
		</html>
	);
}
