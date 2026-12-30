import { render, screen, waitFor } from '../test/test-utils';
import { describe, expect, it } from 'vitest';
import { QRCodeImage } from '../components/elements/qrcode.components';

describe('QRCodeImage', () => {
	it('renders an opaque QR payload as an image', async () => {
		render(<QRCodeImage value="threemuses:garment:GAR-1001-A" alt="Garment QR code" />);

		await waitFor(() => {
			const image = screen.getByRole('img', { name: 'Garment QR code' });
			expect(image).toHaveAttribute('src', expect.stringContaining('data:image/png'));
		});
	});
});
