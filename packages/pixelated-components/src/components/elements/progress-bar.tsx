import React from 'react';
import PropTypes, { InferProps } from 'prop-types';
import { visualTones } from '../structure/callout';
import './progress-bar.css';

ProgressBar.propTypes = {
	label: PropTypes.string,
	value: PropTypes.number.isRequired,
	max: PropTypes.number.isRequired,
	tone: PropTypes.oneOf([...visualTones]),
};
export type ProgressBarType = InferProps<typeof ProgressBar.propTypes>;
const toneClasses = {
	neutral: 'tone-neutral',
	info: 'tone-info',
	success: 'tone-success',
	warning: 'tone-warning',
	error: 'tone-error',
} as const;
export function ProgressBar({ label, value, max, tone: providedTone = 'neutral' }: ProgressBarType) {
	const tone = providedTone ?? 'neutral';
	const percentage = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
	return (
		<div className={`progress-bar ${toneClasses[tone]}`}>
			{label && <div className="progress-bar-label"><span>{label}</span><span>{value} / {max}</span></div>}
			<progress max={max} value={value} />
			<span className="progress-bar-value">{percentage.toFixed(0)}%</span>
		</div>
	);
}
