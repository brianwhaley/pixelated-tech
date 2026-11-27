"use client";

import React, { useState } from "react";
import { PageSection, PageGridItem, usePixelatedConfig } from "@pixelated-tech/components";
import { CartButton } from "@pixelated-tech/components/shoppingcartclient";
import { SmartImage } from "@pixelated-tech/components";
import { Hero } from "@pixelated-tech/components";
import { MenuAccordion, MenuAccordionButton } from "@pixelated-tech/components";
import { heroImages } from "./hero-images";

export default function Header() {
	const routes = usePixelatedConfig()?.routes ?? [];
	const [heroImage] = useState<string>(heroImages[Math.floor(Math.random() * heroImages.length)]);

    
	return (
		<>
			<div className="header-actions">
				<MenuAccordionButton />
				<CartButton href="/cart" />
			</div>
			<MenuAccordion menuItems={routes} />
			<PageSection columns={1} maxWidth="100%"id="header-section">
				<Hero 
					variant="static"
					img={heroImage}
					height="40vh">
					<PageSection columns={1} maxWidth="100%" id="logo-section">
						<PageGridItem>
							<a href="/">
								<SmartImage 
									id="logo"
									src="/images/logo/three-muses-color-round.png" 
									aboveFold={true} 
									width={450}
									height={450}
									sizes="(max-width: 480px) 100vw, 432px"
									alt="The Three Muses of Bluffton Logo"/>
							</a>
						</PageGridItem>
					</PageSection>
				</Hero>
			</PageSection>
		</>
	);
}
