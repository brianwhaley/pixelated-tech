"use client";

import { PageTitleHeader, PageSectionHeader } from "@pixelated-tech/components";
import { Callout } from "@pixelated-tech/components";
import { PageSection, PageGridItem } from "@pixelated-tech/components";
import { SocialTags } from "@pixelated-tech/components";
 
export default function Work() {
    
	return (
		<> 
			<PageSection columns={8} background="#DDD" id="about-section">
				<PageGridItem columnStart={1} columnEnd={9}>
					<PageTitleHeader title="About Brian Whaley" />
				</PageGridItem>
				<PageGridItem columnStart={1} columnEnd={9}>
					<Callout
						variant='boxed'
						layout='horizontal'
						url="/workportfolio"
						img='/images/brianwhaley-headshot.jpg'
						title='Work Portfolio'
						content='I am an Information Technology leader accomplished in building and managing global high-performance teams, 
							launching and managing digital products, and developing and executing unified product and technology strategies. 
							I have managed Highly available e-commerce portals, web sites, web applications, and mobile applications, 
							in the media, finance, pharmaceutical, and telecommunications industries, 
							leading departments up to 300 staff, budgets to $50 million, using onshore staff, offshore partners, and hybrid teams.'
						buttonText="" />
				</PageGridItem>
			</PageSection>

			<PageSectionHeader title="Career Overview" />
			<PageSection columns={3} className="section" id="career-section">
				<Callout
					layout='vertical' 
					url='/resume' 
					img='/images/stock/resume.jpg'
					imgShape='squircle'
					title='Resume'
					content='A digital version of my curriculum vitae, with a 
						professional summary, contact information, education, skills,
						qualifications, work history, projects, voluteer work, certifications, 
						honors and awards, training and conferences, and rererences.'
					buttonText="" />
				<Callout
					layout='vertical' 
					url='https://www.linkedin.com/in/brianwhaley' 
					img='https://www.pixelated.tech/images/logos/linkedin-logo.png'
					imgShape='squircle' 
					title='LinkedIn'
					content='Check out my LinkedIn profile, including my experience, education, licenses and certifications, 
						projects, volunteering, skills, courses, honors and awards, social media activity, 
						and recommendations from peers and teammates.'
					buttonText="" />
				<Callout
					layout='vertical' 
					url='/readme' 
					img='/images/stock/readme.jpg'
					imgShape='squircle'
					title='Readme'
					content="The objective of my README is to share who I am, set some expectations, 
						and share management styles. What I don't want this document to do is dictate how to work with me. 
						I believe that good leaders adjust to the personality styles of the people working with them."
					buttonText="" />
				<Callout
					layout='vertical' 
					url='http://twitter.com/brianwhaley' 
					img='https://www.pixelated.tech/images/logos/x-logo.png'
					imgShape='squircle' 
					title='X (Twitter)'
					content='I use this account to regularly post great articles I come across that strike me on topics such as 
						leadership, coaching, team culture, industry trends, technology topics, architectural patterns, and more. '
					buttonText="" />
				<Callout
					layout='vertical' 
					url='https://www.goodreads.com/review/list/49377228-brian-whaley?shelf=books-for-work' 
					img='https://www.pixelated.tech/images/logos/goodreads-logo.png'
					imgShape='squircle' 
					title='Goodreads'
					content='This Goodreads Shelf is a collection of books that i have found to be 
						invaluable to build, strengthen, and manage my career and leadership skills over my career, 
						i hope these are useful to you too. '
					buttonText="" />
				<Callout
					layout='vertical' 
					url='https://github.com/brianwhaley'
					img='https://www.pixelated.tech/images/logos/github-logo.png'
					imgShape='squircle' 
					title='GitHub Portfolio'
					content='This is a link to my GitHub account.  The primary repository is a monorepo I use to build custom web sites for small businesses, and the underlying platform components.'
					buttonText="" />
			</PageSection>

			<PageSection columns={1} background="#DDD" id="social-section">
				<PageGridItem>
					<SocialTags />
				</PageGridItem>
			</PageSection>
				

			<PageSectionHeader title="My Personal Side" />
			<PageSection columns={3} id="personal-section">
				<Callout
					layout='vertical' 
					url="/recipes" 
					img='/images/pizza-gaine.jpg'
					imgShape='squircle' 
					title='Family Recipes'
					content='This is my recipe book. It is a collection of recipes from 3 generations of my family, 
						from my friends, and my life as an Italian-American and as a Bariatric Patient. 
						I have cooked most of the recipes myself. I have tasted them all, however, 
						and they are fantastic! Please enjoy!'
					buttonText="" />
				<Callout
					layout='vertical' 
					url='https://www.pixelvivid.com/photography' 
					img='https://farm6.staticflickr.com/5682/21652998256_7c5d0ce495_b.jpg'
					imgShape='squircle' 
					title='Stock Photography'
					content='I have converted my passion of Landscape, Macro, and Travel Photography 
						into a budding Stock Photography Portfolio.  Check out my work on 
						iStockPhoto or ShutterStock, or see my books on Blurb or Shutterfly. '
					buttonText="" />
				<Callout
					layout='vertical' 
					url='https://www.pixelvivid.com/customsunglasses' 
					img='/images/blue-splatter-3.jpg'
					imgShape='squircle' 
					title='Custom Sunglasses'
					content='I refurbish, repair, and customize Oakley sunglasses. I enjoy providing custom paint jobs with a splash of colors - marbled, splattered, and dripped. Custom colors and patterns can all be customized. As the customer, you choose!'
					buttonText="" />
			</PageSection>
		</>
	);
}
