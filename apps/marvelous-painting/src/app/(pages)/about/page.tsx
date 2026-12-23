"use client";

import React from "react";
import { PageTitleHeader, PageSection, PageSectionHeader } from "@pixelated-tech/components";

export default function AboutPage() {
	return (
		<>
			<PageTitleHeader title="About Marvelous Painting" />
			<PageSection columns={1} maxWidth="1024px" padding="20px" id="history-section">
				<PageSectionHeader title="A painting and remodeling partner in Northern New Jersey" />
				<p>Marvelous Painting has provided residential and commercial painting and related improvement services since 1993. The company began with painting services and expanded into exterior work, renovations, kitchens, bathrooms, decks, crown molding, wainscoting, and custom carpentry.</p>
				<p>Each project is approached with careful preparation, quality materials, clear communication, and attention to the home or business being improved.</p>
			</PageSection>

			<PageSection columns={1} maxWidth="1024px" padding="20px" id="commitment-section">
				<PageSectionHeader title="The Marvelous quality commitment" />
				<p>Marvelous Painting is fully licensed and insured, certified in lead-safe work practices by the EPA, and committed to professional, reliable service at a reasonable price.</p>
				<p>The company uses quality materials and works toward durable results through preparation, finish work, cleanup, and final inspection.</p>
			</PageSection>

		</>
	);
}
