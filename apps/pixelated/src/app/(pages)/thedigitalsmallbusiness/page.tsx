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
		"Built around our experiences every day at Pixelated Technologies, The Digital Small Business helps service businesses, contractors, retailers, and other local business owners make smart decisions about their digital presence.",
		"Rather than chasing trends or confusing acronyms, the book connects digital strategy to the work already happening inside a small business: serving customers, communicating clearly, earning trust, and improving operations.",
		"Owning your home base: Use your website as the dependable foundation for your business while social channels act as changing signs and billboards that point people back to it.",
		"Serving every customer: Make it easier for digital shoppers to find and contact you without losing the loyal customers who still call, visit, or rely on word of mouth.",
		"Protecting your reputation: Build trust through accurate information, useful content, and authentic customer feedback instead of shortcuts that can damage credibility.",
		"Closing the feedback loop: Turn everyday customer questions, service experiences, and operational improvements into stronger communication and a more effective online presence.",
		"Use this book as a practical resource for deciding what your business needs next, then explore how Pixelated Technologies can help apply those principles through web development, content, SEO, analytics, accessibility, and ongoing digital support.",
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
					<PageSectionHeader title="by Brian T. Whaley, Owner of Pixelated Technologies" />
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

			</PageSection>

			<PageSection columns={1} maxWidth="1024px" id="the-digital-small-business-next-steps">
				<PageGridItem>
					<PageSectionHeader title="Apply the Ideas to Your Business" />
					<p>
						Explore our <a href="/services">digital services</a> to see how these principles can support your website, content, search visibility, and ongoing digital operations.
					</p>
					<p>
						<a href="/schedule">Schedule a digital assessment</a> to discuss your current presence and decide what to improve next, or visit the <a href="https://www.brianwhaley.com/thedigitalsmallbusiness">author and book page</a> for the full book description and edition details.
					</p>
				</PageGridItem>
			</PageSection>

			<PartnerTags category="thedigitalsmallbusiness" title="The Digital Small Business Links" columns={8}/>
        
		</>
	);
}
