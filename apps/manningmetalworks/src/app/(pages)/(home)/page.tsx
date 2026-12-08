import { getContentfulAssetsByTag, normalizeContentfulAssetUrl, PageSection, PageTitleHeader, PageSectionHeader, Carousel, type CarouselCardType } from '@pixelated-tech/components';
import { getFullPixelatedConfig } from '@pixelated-tech/components/server';
import { ServicesTiles } from '@pixelated-tech/components';
import { Callout } from '@pixelated-tech/components';
import { SmartImage } from '@pixelated-tech/components';
import { BlogPostList } from "@pixelated-tech/components";

/* 
Alternative Tag Lines
"Morris County's Choice for Certified Craftsmanship & 24/7 Reliability."
"Legacy of Excellence: Father-and-Son Owned, Artisan-Grade Fabrication."
"From Ornamental Art to Industrial Strength—We Weld It All."
"Your On-Site Solution for Precision Welding, Day or Night."
"Forging Relationships Through Quality Fabrication and Expert Repair."
*/
 
export default async function Home() {
	const pixelatedConfig = getFullPixelatedConfig();
	const contentful = pixelatedConfig.integrations?.contentful;
	const assets = await getContentfulAssetsByTag({
		apiProps: {
			base_url: contentful?.base_url ?? '',
			space_id: contentful?.space_id ?? '',
			environment: contentful?.environment ?? '',
			delivery_access_token: contentful?.delivery_access_token ?? '',
		},
		tag: 'gallery',
	});
	const imageAssets = Array.isArray(assets?.items)
		? assets.items.filter((asset: any) => asset.fields?.file?.contentType?.startsWith('image/'))
		: [];
	const galleryCards: CarouselCardType[] = imageAssets.map((asset: any, index: number) => ({
		index,
		cardIndex: 0,
		cardLength: imageAssets.length,
		image: `${normalizeContentfulAssetUrl(asset.fields.file.url)}?fm=webp&q=50`,
		imageAlt: asset.fields.description || asset.fields.title || 'Manning Metalworks project',
	}));

	return (
		<>
			<PageSection columns={1} maxWidth="1024px" id="home-section">
				<PageTitleHeader title="Manning Metalworks" />
				<div className="scroll-fade-element" suppressHydrationWarning>
					<SmartImage 
						src="https://images.ctfassets.net/j4mgog9ij96e/1MaG6Df6MAvH51fxD9Vuy9/c8ff719bef2931f05ff9bc7a19e80918/img-0410-v2.png?fm=webp" 
						alt="Manning Metalworks" 
						width={200} height={200} 
						aboveFold={true} 
						style={{ float: "left", marginRight: "20px", marginBottom: "20px", borderRadius: "20px" }} />
					<p>
						Manning Metalworks is a premier, son-and-father owned fabrication firm based in Morris County, dedicated to providing Morris County with elite-level residential, commercial, and municipal metal solutions. Our foundation is built on a legacy of master-level craftsmanship, merging Tim Manning's experience at prestigious national firms and local expertise with Greg Manning's precision and AWS-certified welding techniques. We take pride in being a local, family-operated business that treats every structural beam, ornamental gate, and emergency repair with an artisan's attention to detail. Whether we are fabricating complex stainless steel components for a commercial kitchen or providing on-site structural reinforcement for heavy machinery, our mission is to deliver durable, code-compliant results that stand the test of time.
					</p>
					<p>
						We understand that metal failures do not wait for business hours, which is why we have positioned ourselves as the region's most reliable 24/7 mobile welding partner. Our fully equipped mobile rigs allow us to bring a complete fabrication shop directly to your doorstep or job site, minimizing downtime and restoring security at any hour of the day or night. From the initial design phase to the final quality inspection, we prioritize transparent communication and a 100% satisfaction guarantee. By choosing Manning Metalworks, you are investing in a partnership built on a reputation for excellence, safety, and a deep-seated passion for the finer details of the craft.
					</p>
				</div>
			</PageSection>

			<PageSectionHeader title="Our Services" />
			<PageSection columns={3} maxWidth="1024px" id="home-services-section">
				<ServicesTiles
					variant="boxed"
					imgShape="square"
					imgSizes="(max-width: 480px) calc(100vw - 40px), (max-width: 768px) calc(50vw - 30px), 240px"
				/>
			</PageSection>

			<PageSection columns={1} maxWidth="1024px" id="home-quality-section">
				<PageSectionHeader title="Our Quality Promise" />

				<Callout
					variant="boxed grid"
					gridColumns={{ left: 1, right: 3 }}
					layout="horizontal"
					img="https://images.ctfassets.net/j4mgog9ij96e/3MWxQf0bBzfA9fKyX8YlR/8978cac4569a3422331f5a66313be23f/manning-repair.jpg?fm=webp"
					url="/services#callout-247-mobile-welding-services"
					subtitle="At Manning Metalworks, our reputation is forged in every weld we strike. We combine a 100% satisfaction guarantee with a sophisticated quality control system to ensure that every residential, commercial, and municipal project meets the highest industry standards for safety and durability."
					title="Our Commitment to Quality"
					buttonText="Read More about our Services"
				/>
				<div className="scroll-fade-element" suppressHydrationWarning>
					<p>
						We believe that true quality is defined by the peace of mind we provide to our customers long after we have left the job site. Our commitment to excellence starts with the deliberate selection of premium-grade materials—whether it be structural carbon steel, architectural stainless steel, or high-performance aluminum—ensuring that the foundation of your project is built to last. We utilize a rigorous Quality Control System that governs every phase of our process, from the initial material inspection to the final accurate testing of structural joints. By employing a highly professional staff of AWS-certified welders, we ensure that our workmanship remains unrivalled in the Morris County area. We don't just aim to meet your expectations; we aim to set the local benchmark for what professional metal fabrication should look like, standing firmly behind our work with a comprehensive 100% Satisfaction Guarantee.
					</p>
					<p>
						Our reputation in the community is our most valuable asset, and we protect it by treating every project with the same level of professional discipline, regardless of its scale.  This technical precision is matched by a customer-centric approach that prioritizes clear communication and transparent results. By choosing Manning Metalworks, you are partnering with a qualified team that understands the intersection of safety and aesthetics. We are dedicated to providing a seamless experience where professional standards and elite-level craftsmanship converge, ensuring that every gate, beam, or repair we touch serves as a lasting testament to our dedication to our craft and our neighbors.
					</p>
				</div>
			</PageSection>

			<PageSection columns={1} maxWidth="1024px" id="home-section">
				<PageSectionHeader title="Read Our Most Recent Blog Post" />
				<BlogPostList showCategories={false} count={1} />
			</PageSection>

			<PageSection columns={1} maxWidth="1024px" id="home-section">
				<PageSectionHeader title="Recent Gallery Photos" />
				<Carousel cards={galleryCards} variant="continuous" imgFit="cover" />
			</PageSection>

			<PageSection columns={1} maxWidth="1024px" id="home-section">
				<PageSectionHeader title="Manning Metalworks in the News" />
				<Callout
					variant="boxed grid"
					boxShape="square"
					gridColumns={{ left: 1, right: 4 }}
					layout="horizontal"
					img="/images/logo/mm-logo-img-white-bg.webp"
					url="https://www.einnews.com/pr_news/961145939/manning-metalworks-expands-operations-with-move-to-new-facility-in-dover-new-jersey"
					title="Manning Metalworks Expands Operations with Move to New Facility in Dover, New Jersey" 
					subtitle="The son-and-father commercial welding and custom metal fabrication company relocates to 118 Lincoln Avenue to increase shop capacity across Morris County."
					buttonText=""
				/>
			</PageSection>

		</>
	);
}
