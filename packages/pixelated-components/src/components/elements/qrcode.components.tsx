'use client';

import { useEffect, useState } from 'react';
import PropTypes, { InferProps } from 'prop-types';
import QRCode from 'qrcode';
import { SmartImage } from './smartimage';

/**
 * QRCodeImage — generates an accessible QR code image from a string value.
 * @param {string} [props.value] - The value encoded in the QR code.
 * @param {string} [props.alt] - Alternative text for the QR code image.
 * @param {number} [props.size] - Width and height of the QR code image in pixels.
 */
QRCodeImage.propTypes = {
	value: PropTypes.string.isRequired,
	alt: PropTypes.string,
	size: PropTypes.number,
};
export type QRCodeImageType = InferProps<typeof QRCodeImage.propTypes>;
export function QRCodeImage({ value, alt = 'QR code', size = 160 }: QRCodeImageType) {
	const qrValue = value ?? '';
	const qrAlt = alt ?? 'QR code';
	const qrSize = size ?? 160;
	const [dataUrl, setDataUrl] = useState('');
	const [error, setError] = useState('');

	useEffect(() => {
		let active = true;
		setDataUrl('');
		setError('');
		QRCode.toDataURL(qrValue, {
			errorCorrectionLevel: 'M',
			margin: 1,
			width: qrSize,
		}).then(nextDataUrl => {
			if (active) setDataUrl(nextDataUrl);
		}).catch(nextError => {
			if (active) {
				console.error('Unable to generate QR code.', nextError);
				setError('QR code unavailable');
			}
		});
		return () => {
			active = false;
		};
	}, [qrSize, qrValue]);

	if (error) return <span role="img" aria-label={error}>{error}</span>;
	if (!dataUrl) return <span aria-label="Generating QR code">Generating QR code...</span>;
	return <SmartImage src={dataUrl} alt={qrAlt} width={qrSize} height={qrSize} variant="img" />;
}
