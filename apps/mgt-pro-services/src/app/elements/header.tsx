"use client";

import { PageSection, usePixelatedConfig } from "@pixelated-tech/components";
import { SmartImage } from "@pixelated-tech/components";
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
					<SmartImage
						id="logo"
						src="/images/mgt-pro-services-logo-horizontal.webp"
						alt={config?.siteInfo?.name ? `${config.siteInfo.name} Logo` : "Site Logo"}
						aboveFold={true}
						width={800}
						height={300}
					/>
				</a>
			</PageSection>
		</>
	);
}
