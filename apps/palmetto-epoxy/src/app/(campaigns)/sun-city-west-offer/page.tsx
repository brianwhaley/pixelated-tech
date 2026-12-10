 
"use client"; 

import * as CalloutLibrary from "@/app/elements/calloutlibrary";
import { PageSection, PageSectionHeader, PageGridItem } from "@pixelated-tech/components";
import { FacebookPixel, FormEngine, getFacebookAttributionData } from "@pixelated-tech/components";
import { SmartImage } from "@pixelated-tech/components";
import formData from "@/app/data/contactform-sm.json";

// formData.fields.find((field) => field.props?.name === "to")!.props.value = "brian.whaley@gmail.com";

export default function SunCityWestOffer() {
    
	const trackLead = () => {
		if (typeof window === "undefined") return;
		const fbq = (window as Window & {
            fbq?: (...args: unknown[]) => void;
        }).fbq;
		if (typeof fbq !== "function") return;
		const attributionData = getFacebookAttributionData();
		fbq("trackCustom", "ContactSubmit", attributionData);
		fbq("track", "Lead", attributionData);
	};

	return (
		<div id="landing-page">

			<CalloutLibrary.PageTitle title="Sun City West Exclusive" />
			<h1>10% Off Garage Makeovers<br />(Book by Dec 31)</h1>

			<PageSection columns={2} maxWidth="1024px" id="landing-section">

				<PageGridItem columnStart={1} columnEnd={-1}>
					<SmartImage
						id="sun-city-west-offer-before-after"
						src="/images/sun-city-west-offer-before-after.png"
						alt="Sun City West Offer Before and After"
						aboveFold={true} 
						width={1024}
					/>
				</PageGridItem>

				<PageGridItem>

					<h2>Time for a Garage Makeover?</h2>

					<br />

					<p>Tired of staring at stained, dusty concrete every time you pull into the garage? We've already helped dozens of your neighbors right here in Sun City Hilton Head transform their garages, lanais, and patios into clean, showroom-quality spaces - and now it's Sun City West's turn.</p>
        
					<p>At Palmetto Epoxy, we don't do cheap, peeling DIY paint kits. We install industrial-grade, UV-stable polyaspartic and epoxy flooring built to handle Lowcountry humidity, hot tires, and everyday wear without flaking or yellowing.</p>

					<p>Book your installation before December 31, 2026, and take 10% off your entire project.</p>

					<h2>Why Sun City West Homeowners Choose Us:</h2>

					<ul>
						<li><strong>Fast 1 - 2 Day Turnaround:</strong> Walk on your new floor the next day and park on it in 48 hours.</li>

						<li><strong>Custom Flake Finishes:</strong> Choose from popular coastal blends (including the four samples shown above) to match your home's style.</li>

						<li><strong>Easy to Clean & Slip-Resistant:</strong> Say goodbye to concrete dust—just hose it down or mop it clean.</li>

						<li><strong>Local, Straight-Shooting Service:</strong> No high-pressure sales tactics. Dennis and the crew show up on time, do the job right, and treat your home like our own.</li>

						<li><strong>Year-End Discount:</strong> Even if your installation date lands in January, getting on the schedule before December 31 locks in your 10% year-end discount.</li>
					</ul>

					<br />

					<h2>Ready to transform your space?</h2>

					<br />
                    
					<p>Complete the form here, or Call or text at (516) 510-8186 and mention the Sun City West Year-End Offer.  Let us show you why Sun City West homeowners trust Palmetto Epoxy for their flooring needs.</p>
				</PageGridItem>

				<PageGridItem>
					<div className="contact-us-wrapper">
						<PageSectionHeader title="Contact Us For a Free Quote" />
						<div>
                            Please fill out the form below. 
                            We would LOVE to answer any questions or to setup 
                            an appointment to talk about our favorite subject… 
                            Epoxy Flooring! 
							<br /><br /><br /><br />
						</div>
						<FacebookPixel pixelId="2272268106901362" />
						<FormEngine formData={formData} onSuccess={trackLead} />
					</div>
				</PageGridItem>

			</PageSection>

			{ /* <PageSection columns={1} maxWidth="1024px"id="home-reviews-section">
				<PageSectionHeader title="Clean, Polished Epoxy Flooring for a Space you will Love!" />
				<ContentfulReviewsCarousel
					reviewContentType="reviews"
					itemName="Epoxy Flooring Service"
					itemType="Service"
					publisherName="Palmetto Epoxy"
					maxReviews={100}
					draggable={true}
					imgFit='contain'
				/>
			</PageSection> */}

		</div>
	);
}
