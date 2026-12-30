"use client";

import { useState } from "react";
import { PageSection, SmartImage, usePixelatedConfig } from "@pixelated-tech/components";
import { Hero, PageGridItem } from "@pixelated-tech/components";
import { PageTitleHeader } from "@pixelated-tech/components";
import { heroImages } from "./hero-images";

export default function Header() {
	const config = usePixelatedConfig();
	const [heroImage] = useState<string>(heroImages[Math.floor(Math.random() * heroImages.length)]);

	return (
		<>
			<PageSection columns={1} maxWidth="100%" id="header-section">
				<Hero 
					variant="static"
					img={heroImage}
					height="25vh">
					<PageSection columns={1} maxWidth="100%" id="logo-section" className="text-outline">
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
                        <PageGridItem>
                            <PageTitleHeader title="Alterations Manager" />
                        </PageGridItem>
					</PageSection>
				</Hero>
			</PageSection>
            
		</>
	);
}
