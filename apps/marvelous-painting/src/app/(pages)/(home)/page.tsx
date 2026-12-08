"use client"; 

import React from 'react';
import { PageSection, PageTitleHeader, PageSectionHeader, PageGridItem } from '@pixelated-tech/components';
import { usePixelatedConfig } from '@pixelated-tech/components';
import { SocialTags } from '@pixelated-tech/components';
import { BlogPostList } from '@pixelated-tech/components';
import { ServicesTiles } from '@pixelated-tech/components';

export default function Home() {
	const config = usePixelatedConfig();
	const siteInfo = config?.siteInfo;
	const siteName = siteInfo?.name || "Marvelous Painting";
	return (
		<>
			<PageSection columns={1} maxWidth="1024px" id="home-header-section">
				<PageTitleHeader title={`${siteName}: Painting, Carpentry, and Remodeling in Northern New Jersey`} />
			</PageSection>


			<PageSection columns={3} maxWidth="1024px" gap="20px" id="home-services-section">
				<PageGridItem columnStart={1} columnEnd={-1} >
					<PageSectionHeader title="Crafted improvements for the way you live" />
				</PageGridItem>

				<ServicesTiles
					variant="boxed"
					imgShape="square"
					imgSizes="(max-width: 480px) calc(100vw - 40px), (max-width: 768px) calc(50vw - 30px), 240px"
				/>

			</PageSection>

			<SocialTags />

			<PageSection id="home-blog-section" columns={1} >
				<PageSectionHeader title="Ideas for your next project" />
				<BlogPostList count={1} showCategories={false} />
			</PageSection>
            
		</>
	);
}
 