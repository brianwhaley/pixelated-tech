"use client";

import { PageSection, SmartImage, usePixelatedConfig } from "@pixelated-tech/components";
import { MenuAccordion, MenuAccordionButton } from "@pixelated-tech/components";

export default function Header() {
	const config = usePixelatedConfig();
	const routes = config?.routes || [];
    
	return (
		<>
			<MenuAccordionButton />
			<MenuAccordion menuItems={routes} />
			<PageSection columns={1} id="header-section">
				<a href="/">
					<SmartImage src="/images/logo.webp" alt={config?.siteInfo?.name || "Marvelous Painting"} width={240} height={80} />
				</a>
			</PageSection>
		</>
	);
}
