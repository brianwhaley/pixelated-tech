/// <reference types="vitest" />
import React from 'react';
// stub entire components package so we don't load compiled dist files (404.js import causes missing CSS error)
vi.mock('@pixelated-tech/components', async () => {
	const { SmartImage } = await vi.importActual('@/components/elements/smartimage');
	return {
		SmartImage,
	};
});
import { screen } from '@testing-library/react';
import { render } from '../test/test-utils';
import { Hero } from '@/components/structure/hero';

describe('Hero (unit)', () => {
	it('renders the hero image from `img` prop', () => {
		const { container } = render(<Hero img="/images/test.jpg" />);
		const section = container.querySelector('.hero') as HTMLElement;
		expect(section).not.toBeNull();
		expect(section.querySelector('img')).toHaveAttribute('src', expect.stringContaining('/images/test.jpg'));
	});

	it('defaults to static variant when none provided', () => {
		const { container } = render(<Hero img="/images/test.jpg" />);
		const section = container.querySelector('.hero');
		expect(section).not.toBeNull();
		expect(section!.className).toMatch(/\bstatic\b/);
		expect(section!.className).not.toMatch(/\banchored\b/);
	});

	it('renders anchored variant (no background-image check)', () => {
		const { container } = render(<Hero img="/images/test.jpg" variant="anchored" />);
		const section = container.querySelector('.hero') as HTMLElement;
		expect(section).not.toBeNull();
		expect(section.className).toMatch(/\banchored\b/);
		// styled behavior for anchored is handled by CSS, not inline style
	});

	it('supports anchored sticky variant (class present)', () => {
		const { container } = render(<Hero img="/images/test.jpg" variant="anchored" />);
		const section = container.querySelector('.hero') as HTMLElement;
		expect(section).not.toBeNull();
		expect(section.className).toMatch(/\banchored\b/);
	});

	it('background anchored does not render an extra img element', () => {
		render(<Hero img="/images/test.jpg" variant="anchored" />);
		const img = screen.queryByRole('img');
		// current implementation uses background-image; no separate img expected
		expect(img).toBeNull();
	});

	it('renders video variant with video element and no background-image', () => {
		const { container } = render(
			<Hero variant="video" video="/videos/clip.mp4" poster="/videos/poster.jpg" />
		);
		const section = container.querySelector('.hero.video') as HTMLElement;
		expect(section).not.toBeNull();
		// style should not include background-image when video is used
		expect(section.style.backgroundImage).toBe('');
		const videoEl = container.querySelector('video') as HTMLVideoElement;
		expect(videoEl).not.toBeNull();
		expect(videoEl.src).toContain('/videos/clip.mp4');
		expect(videoEl).toHaveAttribute('poster');
		expect(videoEl.getAttribute('poster')).toEqual(expect.stringContaining('/videos/poster.jpg'));
		const posterPreload = Array.from(document.querySelectorAll('link[rel="preload"][as="image"]'))
			.find((link) => link.getAttribute('href')?.includes('/videos/poster.jpg'));
		expect(posterPreload).not.toBeNull();
		expect(posterPreload).toHaveAttribute('fetchpriority', 'high');
	});

	it('renders video variant with optional schema metadata caption', () => {
		const { container } = render(
			<Hero
				variant="video"
				video="/videos/clip.mp4"
				poster="/videos/poster.jpg"
				title="Hero title"
				description="Hero description"
				duration="PT1M"
				caption="Hero caption"
			/>
		);
		const script = container.querySelector('script[type="application/ld+json"]');
		expect(script).not.toBeNull();
		const json = JSON.parse(script!.textContent || '{}');
		expect(json.caption).toBe('Hero caption');
		expect(json.name).toBe('Hero title');
		expect(json.duration).toBe('PT1M');
	});

	it('renders anchored-img variant using SmartImage', () => {
		const originalObserver = window.IntersectionObserver;
		class MockIntersectionObserver {
			observe = vi.fn();
			unobserve = vi.fn();
			disconnect = vi.fn();
		}
		Object.defineProperty(window, 'IntersectionObserver', {
			value: MockIntersectionObserver,
			writable: true
		});

		const { container } = render(<Hero img="/images/test.jpg" variant="anchored-img" imgAlt="Alt" />);
		const hero = container.querySelector('.hero.anchored-img');
		expect(hero).toBeInTheDocument();
		const image = screen.getByRole('img');
		expect(image).toBeInTheDocument();
		expect(image).toHaveAttribute('width', '2000');
		expect(image).toHaveAttribute('height', '1125');
		expect(image).toHaveAttribute('sizes', '100vw');

		window.IntersectionObserver = originalObserver;
	});

	it('renders anchored-div variant with background div', () => {
		const { container } = render(<Hero img="/images/test.jpg" variant="anchored-div" />);
		const bgDiv = container.querySelector('.hero-div-bg-img');
		expect(bgDiv).toBeInTheDocument();
		expect(bgDiv).toHaveStyle('background-image: url(/images/test.jpg)');
	});

	it('renders fallback hero container when no media is given', () => {
		const { container } = render(<Hero variant="video" />);
		const hero = container.querySelector('.hero');
		expect(hero).toBeInTheDocument();
	});
});
