"use client";

import React from "react";
import { PageTitleHeader, PageSection, PageSectionHeader, PageGridItem } from "@pixelated-tech/components";
import { SchemaBook } from "@pixelated-tech/components";
import { Callout } from "@pixelated-tech/components";
import { renderArrayToParagraphs } from "@pixelated-tech/components";
import { PartnerTags } from "@pixelated-tech/components";

const book = {
	name: "The Digital Small Business: A Practical Guide to Build Authority, Win Customers, and Grow Your Business in a Digital-First World",
	image: "/images/the-digital-small-business-cover.jpg",
	copyrightYear: 2026,
	datePublished: "2026-12-03",
	description: [
		"The Digital Small Business, written by accomplished technologist and web developer Brian T. Whaley, is an actionable guide designed for local small business owners seeking to modernize their operations and secure long-term digital growth. Drawing on three decades of industry experience, Whaley outlines how traditional, service-based companies can successfully establish digital visibility, compete in modern markets, and adapt to shifting consumer behaviors without sacrificing their authentic local identity or putting stress and strain on your budget.",
		"The book addresses the essential tools and strategies needed to build a resilient, high-performing digital footprint:",
		"Establishing Digital Authority: Transitioning from \"rented\" social media platforms to an owned digital home base, while utilizing Search Engine Optimization (SEO) and Answer Engine Optimization (AEO) to capture local \"near me\" search traffic and zero-click AI summaries.",
		"Web Design & Infrastructure: Applying mobile-first responsive design, Core Web Vitals optimization, accessibility standards, and streamlined lead-capture workflows to maximize online conversions.",
		"Content & Reputation Management: Developing high-converting service pages, hyper-local content, visual case studies, and automated review systems that turn satisfied clients into vocal brand advocates.",
		"AI & Analytics Integration: Leveraging artificial intelligence for 24/7 client interactions and content drafting, alongside data-driven dashboards to measure ROI and refine growth strategies.",
		"Holistic Marketing: Harmonizing traditional marketing channels - such as direct mail, community sponsorships, vehicle wraps, and face-to-face networking - with modern digital funnels.",
		"Featuring real-world case studies and concluding with a structured 90-Day Action Plan, The Digital Small Business offers small business owners a straightforward roadmap to bridge the gap between physical expertise and digital leadership.",
	],
	genre: [ "Business & Money", "Business Development & Entrepreneurship", "Small Business" ],
	inLanguage: "en-US",
	isFamilyFriendly: true,
	variants: [
		{
			bookFormat: "EBook",
			asin: "B0HTK9LBFT",
			isbn: "9798163206179",
			numberOfPages: 285,
			offerURL: "https://www.amazon.com/dp/B0HTK9LBFT",
			price: "4.99",
		},
		{
			bookFormat: "Paperback",
			asin: "B0HTSBB8P4",
			isbn: "9798163206179",
			numberOfPages: 315,
			offerURL: "https://www.amazon.com/dp/B0HTSBB8P4",
			price: "14.99",
		},
		{
			bookFormat: "Hardcover",
			asin: "B0HTS3SZDY",
			isbn: "9798148322382",
			numberOfPages: 315,
			offerURL: "https://www.amazon.com/dp/B0HTS3SZDY",
			price: "24.99",
		},
	]
};




export default function TheDigitalSmallBusiness() {

	return (
		<>
			<PageSection columns={3} maxWidth="1024px" id="the-digital-small-business-container">
				<PageGridItem columnStart={1} columnEnd={4}>
					<PageTitleHeader title="The Digital Small Business: A Practical Guide to Build Authority, Win Customers, and Grow Your Business in a Digital-First World" />
					<PageSectionHeader title="by Brian T. Whaley" />
					{renderArrayToParagraphs(book.description)}
				</PageGridItem>
				<SchemaBook book={book} />

				<style>{`
				.callout .callout-body .callout-content {
					text-align: center;
				}
			`}</style>

				<Callout
					layout='vertical'
					variant="grid"
					url='https://www.amazon.com/dp/B0HTK9LBFT'
					img='/images/the-digital-small-business-cover.jpg'
					imgShape='bevel'
					title='Kindle Edition'
					subtitle='285 pages'
					content="Published December 3, 2026"
					buttonText='$4.99' />

				<Callout
					layout='vertical'
					url='https://www.amazon.com/dp/B0HTSBB8P4'
					img='/images/the-digital-small-business-cover.jpg'
					imgShape='bevel'
					title='Paperback'
					subtitle='315 pages'
					content="Published December 3, 2026"
					buttonText="$14.99" />

				<Callout
					layout='vertical'
					url='https://www.amazon.com/dp/B0HTS3SZDY'
					img='/images/the-digital-small-business-cover.jpg'
					imgShape='bevel'
					title='Hardcover'
					subtitle='315 pages'
					content="Published December 3, 2026"
					buttonText="$24.99" />

				<br />

				<PageGridItem columnStart={1} columnEnd={-1}>
					<PageSectionHeader title="The Digital Small Business - News and Events" />

					<p><a href="https://www.einpresswire.com/article/961507809/technologist-brian-t-whaley-releases-the-digital-small-business-to-help-local-firms-grow-online">Dec 10, 2026 - EIN Presswire - Technologist Brian T. Whaley Releases The Digital Small Business to Help Local Firms Grow Online</a></p>

				</PageGridItem>

			</PageSection>
			<PartnerTags category="thedigitalsmallbusiness" title="The Digital Small Business Links" columns={8}/>
        
		</>
	);
}
