"use client"; 

import React from 'react';
import { Callout, Carousel, PageSection, PageTitleHeader, PageSectionHeader, PageGridItem, SmartImage, Tiles } from '@pixelated-tech/components';
import { usePixelatedConfig } from '@pixelated-tech/components';
import { SocialTags } from '@pixelated-tech/components';
import { BlogPostList } from '@pixelated-tech/components';
import galleryCards from '../gallery/gallery.json';

const homepageServiceNames = [
	'Exterior Painting',
	'Interior Painting',
	'Crown Molding and Wainscoting',
	'Deck Staining and Restoration',
];

export default function Home() {
	const config = usePixelatedConfig();
	const siteInfo = config?.siteInfo;
	const siteName = siteInfo?.name || "Marvelous Painting";
	const services = siteInfo?.services || [];
	const serviceByName = new Map(services.map((service) => [service.name, service]));
	const carouselCards = services.map((service, index) => ({
		index,
		cardIndex: index,
		cardLength: services.length,
		image: service.image || '/images/marquee.webp',
		imageAlt: service.name,
		headerText: service.name,
		link: `/services/${String(service.name).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
	}));
	return (
		<>
			<PageSection columns={1} maxWidth="1024px" id="home-hero-section">
				<Carousel cards={carouselCards} variant="stack" draggable={true} imgFit="cover" />
			</PageSection>

			<PageSection columns={1} maxWidth="1024px" id="home-title-section">
				<PageTitleHeader title={`${siteName}: Painting, Carpentry, and Remodeling in Northern New Jersey`} />
			</PageSection>

			<PageSection columns={3} maxWidth="1024px" gap="20px" id="home-trust-section">
				<PageGridItem columnStart={1} columnEnd={-1} >
					<PageSectionHeader title="Professional painting and related services" />
				</PageGridItem>
				<PageGridItem>
					<SmartImage src="/images/icon1.webp" alt="Fully licensed and insured" width={96} height={96} />
					<h3>Fully Licensed and Insured</h3>
					<p>Marvelous Painting is fully licensed and insured.</p>
				</PageGridItem>
				<PageGridItem>
					<SmartImage src="/images/icon2.webp" alt="Certified in lead-safe work practices by EPA" width={96} height={96} />
					<h3>Lead-Safe Work Practices</h3>
					<p>Marvelous Painting is certified in lead-safe work practices by the EPA.</p>
				</PageGridItem>
				<PageGridItem>
					<SmartImage src="/images/icon3.webp" alt="Professional reliable service" width={96} height={96} />
					<h3>Professional and Reliable</h3>
					<p>Professional, reliable service at a reasonable price.</p>
				</PageGridItem>
			</PageSection>

			<PageSection columns={1} maxWidth="1024px" id="home-about-section">
				<PageSectionHeader title="About Marvelous Painting - Painters in NJ" />
				<p>Marvelous Painting provides top-quality painting and related services for homes and businesses. The company has provided residential and commercial painting services since 1993 and uses quality materials for long-lasting results.</p>
				<p><a href="/about">About Marvelous Painting</a></p>
			</PageSection>

			<PageSection columns={1} maxWidth="1024px" id="home-services-section">
				<PageSectionHeader title="What we do as painters in New Jersey" />
				{homepageServiceNames.map((name, index) => {
					const service = serviceByName.get(name);
					if (!service) return null;
					return (
						<PageGridItem key={name}>
							<Callout
								variant="boxed"
								layout="horizontal"
								direction={index % 2 === 0 ? 'left' : 'right'}
								title={service.name}
								content={service.short_description}
								img={service.image}
								imgAlt={service.name}
								url={`/services/${String(service.name).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
								buttonText={`View ${service.name}`}
							/>
						</PageGridItem>
					);
				})}
			</PageSection>

			<PageSection columns={1} maxWidth="1024px" id="home-service-areas-section">
				<PageSectionHeader title="Service Areas" />
				<p>Marvelous Painting serves residential and commercial customers throughout Northern New Jersey and nearby communities.</p>
				<p><a href="/service-areas">Residential Service Areas</a> · <a href="/service-areas/berkeley-heights-commercial">Commercial Service Areas</a></p>
			</PageSection>

			<PageSection columns={1} maxWidth="1024px" id="home-process-section">
				<PageSectionHeader title="Painting Process" />
				<div>
					<SmartImage src="/images/process1.webp" alt="Exterior painting process" width={512} height={320} />
					<h3>Exterior Process</h3>
					<p>Power washing, scraping, sanding, priming, painting, clean-up, and inspection.</p>
				</div>
				<div>
					<SmartImage src="/images/process2.webp" alt="Interior painting process" width={512} height={320} />
					<h3>Interior Process</h3>
					<p>Set-up, surface preparation, painting, clean-up, and inspection.</p>
				</div>
				<p><a href="/our-process">See the complete painting process</a></p>
			</PageSection>

			<PageSection columns={1} maxWidth="1024px" id="home-gallery-section">
				<PageSectionHeader title="Recent Works" />
				<Tiles cards={galleryCards.slice(0, 9)} rowCount={3} />
				<p><a href="/gallery">View the complete gallery</a></p>
			</PageSection>

			<PageSection columns={1} maxWidth="1024px" id="home-history-section">
				<PageSectionHeader title="23 Years of Service" />
				<p>Celebrating the past, embracing the future. Nearly 10,000 homes painted.</p>
			</PageSection>

			<PageSection columns={1} maxWidth="1024px" id="home-testimonial-section">
				<PageSectionHeader title="Testimonials" />
				<blockquote>
					<p>Marvelous Painting just completed a painting project and room expansion for me. They were clean and efficient from the start, took pride in their work, and left the finished space in excellent condition.</p>
					<cite>Dennis and Gina Tupper</cite>
				</blockquote>
				<blockquote>
					<p>First time, second time, third time Madan and his team have painted my house. The service has gotten better and better, and the products and workmanship have been excellent.</p>
					<cite>Jeff Carr</cite>
				</blockquote>
				<p><a href="/testimonials">Read more testimonials</a></p>
			</PageSection>

			<SocialTags />

			<PageSection id="home-blog-section" columns={1} >
				<PageSectionHeader title="Ideas for your next project" />
				<BlogPostList count={1} showCategories={false} />
			</PageSection>
            
		</>
	);
}
 