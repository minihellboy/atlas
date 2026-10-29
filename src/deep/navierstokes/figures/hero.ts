import { el, text } from '../../../overview/thumbs/svg';

// Section 2.1's core exponents, rather than the forced-Euler timeline thumbnail.
// These curves illustrate the leading core's scales, not a computed NS solution.
export function coreHero(host: HTMLElement): void {
	const svg = el('svg', { viewBox: '0 0 600 338', role: 'img', 'aria-labelledby': 'ns-hero-title ns-hero-desc' }, host);
	el('title', { id: 'ns-hero-title' }, svg).textContent = 'The core speeds up as its energy decreases';
	el('desc', { id: 'ns-hero-desc' }, svg).textContent = 'Illustration of the paper’s core scaling at h = 0.009. As time remaining decreases from 1 to one millionth, characteristic speed grows by about a thousand times while core kinetic energy falls by about a thousand times. This is not a simulation of the constructed solution.';
	text(svg, 30, 35, 'A smaller core. A faster flow.', { 'font-size': 23, fill: '#eeeef6', 'font-family': 'Georgia, serif' });
	text(svg, 30, 57, 'Core scaling illustration · paper §2.1 · h = 0.009', { 'font-size': 12, fill: '#a2a2b3' });
	const X0 = 72, X1 = 560, Y0 = 85, Y1 = 260;
	const px = (decades: number): number => X0 + decades / 6 * (X1 - X0);
	const py = (exponent: number): number => Y1 - (exponent + 3.2) / 6.4 * (Y1 - Y0);
	for (const e of [-3, 0, 3]) {
		el('line', { x1: X0, x2: X1, y1: py(e), y2: py(e), stroke: e === 0 ? '#424253' : '#272733' }, svg);
		text(svg, X0 - 12, py(e) + 4, e === 0 ? '1×' : e === 3 ? '1,000×' : '0.001×', { 'font-size': 11, 'text-anchor': 'end', fill: '#a2a2b3' });
	}
	for (const [d, label] of [[0, '1'], [3, '0.001'], [6, '0.000001']] as const) {
		text(svg, px(d), Y1 + 20, label, { 'font-size': 11, 'text-anchor': 'middle', fill: '#a2a2b3' });
	}
	for (const [slope, color] of [[0.509, '#f07a6e'], [-0.473, '#6fb3f2']] as const) {
		el('path', { d: `M${px(0)} ${py(0)}L${px(6)} ${py(6 * slope)}`, stroke: color, 'stroke-width': 3, fill: 'none' }, svg);
	}
	text(svg, X1 - 4, py(6 * 0.509) + 22, 'characteristic speed ↑', { 'font-size': 13, 'text-anchor': 'end', fill: '#f07a6e' });
	text(svg, X1 - 4, py(-6 * 0.473) - 12, 'core kinetic energy ↓', { 'font-size': 13, 'text-anchor': 'end', fill: '#6fb3f2' });
	text(svg, X1, 303, 'time remaining, τ = 1 − t → 0', { 'font-size': 12, 'text-anchor': 'end', fill: '#c4c4d0' });
	text(svg, 30, 324, 'Relative to τ = 1 · logarithmic axes · see Figure 3', { 'font-size': 11, fill: '#a2a2b3' });
}
