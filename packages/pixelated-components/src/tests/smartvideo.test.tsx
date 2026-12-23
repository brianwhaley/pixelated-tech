import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render } from '@/test/test-utils';
import { screen, fireEvent } from '@testing-library/react';
import { SmartVideo } from '@/components/elements/smartvideo';

vi.mock('@/components/integrations/cloudinary', () => ({
	buildCloudinaryUrl: vi.fn(),
	buildCloudinaryVideoPosterUrl: vi.fn(),
	DEFAULT_CLOUDINARY_DOMAIN: 'https://res.cloudinary.com/',
	DEFAULT_CLOUDINARY_TRANSFORMS: 'f_auto,c_limit,q_auto,dpr_auto',
}));

import {
	buildCloudinaryUrl,
	buildCloudinaryVideoPosterUrl,
} from '@/components/integrations/cloudinary';
import { pixelatedConfig } from '../test/test-data';
const mockBuildCloudinaryUrl = vi.mocked(buildCloudinaryUrl);
const mockBuildCloudinaryVideoPosterUrl = vi.mocked(buildCloudinaryVideoPosterUrl);

const cloudinaryConfig = {
	siteInfo: {
		url: 'https://www.pixelated.tech',
	},
	integrations: {
		cloudinary: {
			product_env: pixelatedConfig.integrations?.cloudinary?.product_env,
			baseUrl: 'https://res.cloudinary.com/test/',
			transforms: 'f_auto,c_limit,q_auto,dpr_auto',
		},
	},
};

const renderSmartVideo = (ui: React.ReactElement, options = {}) =>
	render(ui, { config: cloudinaryConfig, ...options });

describe('SmartVideo Component', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockBuildCloudinaryUrl.mockImplementation(({ src }) => `https://res.cloudinary.com/test/video/f_auto,c_limit,q_75/${src}`);
		mockBuildCloudinaryVideoPosterUrl.mockImplementation(({ src }) => `https://res.cloudinary.com/test/video/fetch/so_1,f_jpg/${src}`);
	});

	it('renders a video element with the provided src', () => {
		const { container } = renderSmartVideo(
			<SmartVideo src="https://example.com/test-video.mp4" poster="https://example.com/poster.jpg" variant="html" />
		);
		const video = container.querySelector('video');
		expect(video).not.toBeNull();
		expect(video).toHaveAttribute('src', 'https://example.com/test-video.mp4');
		expect(video).toHaveAttribute('poster', 'https://example.com/poster.jpg');
	});

	it('uses Cloudinary for cloudinary variant when config is available', () => {
		const { container } = renderSmartVideo(
			<SmartVideo src="https://example.com/test-video.mp4" poster="https://example.com/poster.jpg" variant="cloudinary" />
		);
		const video = container.querySelector('video');
		expect(video).not.toBeNull();
		expect(mockBuildCloudinaryUrl).toHaveBeenCalledTimes(2);
		expect(video).toHaveAttribute('src', 'https://res.cloudinary.com/test/video/f_auto,c_limit,q_75/https://example.com/test-video.mp4');
		expect(video).toHaveAttribute('poster', 'https://res.cloudinary.com/test/video/f_auto,c_limit,q_75/https://example.com/poster.jpg');
	});

	it('generates a Cloudinary poster when the cloudinary variant has no explicit poster', () => {
		const { container } = renderSmartVideo(
			<SmartVideo src="https://example.com/test-video.mp4" variant="cloudinary" preloadPoster />
		);
		const video = container.querySelector('video');

		expect(video).not.toBeNull();
		expect(mockBuildCloudinaryVideoPosterUrl).toHaveBeenCalledWith(expect.objectContaining({
			src: 'https://example.com/test-video.mp4',
			productEnv: pixelatedConfig.integrations?.cloudinary?.product_env,
			width: 1280,
			seconds: 1,
		}));
		expect(video).toHaveAttribute(
			'poster',
			'https://res.cloudinary.com/test/video/fetch/so_1,f_jpg/https://example.com/test-video.mp4'
		);
		const posterPreload = document.querySelector(
			'link[rel="preload"][as="image"][href="https://res.cloudinary.com/test/video/fetch/so_1,f_jpg/https://example.com/test-video.mp4"]'
		);
		expect(posterPreload).not.toBeNull();
		expect(posterPreload).toHaveAttribute('fetchpriority', 'high');
	});

	it('passes relative sources and the configured origin to Cloudinary', () => {
		const { container } = renderSmartVideo(
			<SmartVideo src="/videos/test-video.mp4" variant="cloudinary" />
		);
		const video = container.querySelector('video');

		expect(video).not.toBeNull();
		expect(mockBuildCloudinaryUrl).toHaveBeenCalledWith(expect.objectContaining({
			src: '/videos/test-video.mp4',
			origin: 'https://www.pixelated.tech',
		}));
	});

	it('falls back to html variant when Cloudinary config is missing', () => {
		const { container } = render(
			<SmartVideo src="https://example.com/test-video.mp4" poster="https://example.com/poster.jpg" variant="cloudinary" />,
			{ config: { integrations: { cloudinary: undefined } } }
		);
		const video = container.querySelector('video');
		expect(video).not.toBeNull();
		expect(video).toHaveAttribute('src', 'https://example.com/test-video.mp4');
		expect(mockBuildCloudinaryUrl).not.toHaveBeenCalled();
	});

	it('normalizes protocol-relative URLs to https', () => {
		const { container } = renderSmartVideo(
			<SmartVideo src="//example.com/test-video.mp4" variant="html" />
		);
		const video = container.querySelector('video');
		expect(video).not.toBeNull();
		expect(video?.getAttribute('src')).toContain('https://example.com/test-video.mp4');
	});

	it('sets preload to auto when aboveFold is true', () => {
		const { container } = renderSmartVideo(
			<SmartVideo src="https://example.com/test-video.mp4" variant="html" aboveFold />
		);
		const video = container.querySelector('video');
		expect(video).not.toBeNull();
		expect(video).toHaveAttribute('preload', 'auto');
	});

	it('does not fall back to the original source on Cloudinary video error', () => {
		const { container } = renderSmartVideo(
			<SmartVideo src="https://example.com/test-video.mp4" poster="https://example.com/poster.jpg" variant="cloudinary" />
		);
		const video = container.querySelector('video');
		expect(video).not.toBeNull();
		fireEvent.error(video!);
		// A browser error must not trigger a second video download from the original source.
		const updated = container.querySelector('video');
		expect(updated).not.toBeNull();
		expect(updated).toHaveAttribute(
			'src',
			'https://res.cloudinary.com/test/video/f_auto,c_limit,q_75/https://example.com/test-video.mp4'
		);
	});

	it('renders JSON-LD schema with caption when caption prop is provided', () => {
		const { container } = renderSmartVideo(
			<SmartVideo
				src="https://example.com/test-video.mp4"
				poster="https://example.com/poster.jpg"
				variant="html"
				title="Test Video"
				description="A sample video"
				uploadDate="2025-01-01"
				duration="PT2M"
				caption="Sample caption"
			/>
		);
		const script = container.querySelector('script[type="application/ld+json"]');
		expect(script).not.toBeNull();
		const json = JSON.parse(script!.textContent || '{}');
		expect(json.caption).toBe('Sample caption');
		expect(json.name).toBe('Test Video');
		expect(json.duration).toBe('PT2M');
	});

	it('renders JSON-LD schema with title, description, uploadDate, and duration', () => {
		const { container } = renderSmartVideo(
			<SmartVideo
				src="https://example.com/test-video.mp4"
				poster="https://example.com/poster.jpg"
				variant="html"
				title="Test Video"
				description="A sample video"
				uploadDate="2025-01-01"
				duration="PT2M"
			/>
		);
		const script = container.querySelector('script[type="application/ld+json"]');
		expect(script).not.toBeNull();
		const json = JSON.parse(script!.textContent || '{}');
		expect(json.name).toBe('Test Video');
		expect(json.description).toBe('A sample video');
		expect(json.uploadDate).toBe('2025-01-01');
		expect(json.duration).toBe('PT2M');
	});

	it('supports optional controls and loop props', () => {
		const { container } = renderSmartVideo(
			<SmartVideo src="https://example.com/test-video.mp4" variant="html" controls loop muted />
		);
		const video = container.querySelector('video');
		expect(video).toHaveAttribute('controls');
		expect(video).toHaveAttribute('loop');
		expect(video?.muted).toBe(true);
	});
});
