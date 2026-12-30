"use client";

import { useMemo, useState } from "react";
import { MenuAccordion, PageSectionHeader, SidePanel, usePixelatedConfig } from "@pixelated-tech/components";

export default function Nav() {
	const config = usePixelatedConfig();
	const [isOpen, setIsOpen] = useState(false);
	// const phaseOnePaths = new Set(['/', '/intake', '/orders', '/garments']);
	const routes = useMemo(
		() => (config?.routes ?? [])
			// .filter(route => phaseOnePaths.has(route.path))
			.map(route => ({
				...route,
				name: route.title || route.path,
			})),
		[config?.routes],
	);

	return (
        <>
                <SidePanel
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                onToggle={() => setIsOpen(current => !current)}
                position="left"
                width="300px"
                showOverlay={true}
                showTab={true}
                tabIcon="☰"
            >
                <PageSectionHeader title="Alterations Manager" />
                <MenuAccordion menuItems={routes} />
            </SidePanel>
        </>
	);
}
