"use client";

import { FourOhFour } from "@pixelated-tech/components";

const data404 = {
	"images": [
		{
			"img": "/images/logo/three-muses-color-round.png",
			"text": "Page Not Found.",
			"description": "Page Not Found"
		}
	]
};

export default function NotFound() {
	return (
		<section id="notfound-section">
			<div className="section-container">
				<FourOhFour images={data404.images} />
			</div>
		</section>
	);
}
