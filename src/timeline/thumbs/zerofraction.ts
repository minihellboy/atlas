import { createSvg, el, smooth, text, type Thumb } from '../../overview/thumbs/svg';

// Proven lower bounds for the proportion of nontrivial zeros of ζ on the
// critical line: Selberg's positive proportion (1942), Levinson's method and
// its refinements, then the 2026 jump to 67.25%. Values (all zeros counted
// with multiplicity): Levinson 1974 0.3474, Conrey 1989 0.4088,
// Bui–Conrey–Young 2011 0.4105, Pratt–Robles–Zaharescu–Zeindler 2020 0.417293.
export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const X0 = 30, X1 = 262, Y0 = 26, Y1 = 150;
	const xOf = (year: number): number => X0 + ((year - 1938) / (2030 - 1938)) * (X1 - X0);
	const yOf = (f: number): number => Y1 - f * (Y1 - Y0);

	for (const f of [0, 0.25, 0.5, 0.75, 1]) {
		el('line', { x1: X0, x2: X1, y1: yOf(f), y2: yOf(f), stroke: f === 0 ? '#3a3a48' : '#1e1e28' }, svg);
		text(svg, X0 - 4, yOf(f) + 3, `${f * 100}%`, { 'text-anchor': 'end', 'font-size': 7, fill: '#5c5c6c' });
	}
	for (const year of [1950, 1975, 2000, 2025]) text(svg, xOf(year), Y1 + 10, String(year), { 'text-anchor': 'middle', 'font-size': 7, fill: '#5c5c6c' });
	text(svg, X1, yOf(1) - 3, 'RH: 100%', { 'text-anchor': 'end', 'font-size': 7.5, fill: '#6a6a7a' });
	el('line', { x1: X0, x2: X1, y1: yOf(2 / 3), y2: yOf(2 / 3), stroke: '#5fad56', 'stroke-opacity': 0.35, 'stroke-dasharray': '2 3' }, svg);
	text(svg, X0 + 3, yOf(2 / 3) - 3, '2/3', { 'font-size': 7, fill: '#5fad56', 'fill-opacity': 0.7 });

	// Selberg: a positive but tiny proportion
	const HIST: [number, number, string][] = [
		[1942, 0.012, 'Selberg > 0'],
		[1974, 0.3474, 'Levinson 34.7%'],
		[1989, 0.4088, 'Conrey 40.9%'],
		[2011, 0.4105, 'Bui–Conrey–Young 41.05%'],
		[2020, 0.417293, 'PRZZ 41.73%'],
	];
	let d = `M${xOf(HIST[0][0])} ${yOf(0)}`;
	for (let i = 0; i < HIST.length; i++) {
		const f = HIST[i][1];
		d += `V${yOf(f).toFixed(1)}H${xOf(i + 1 < HIST.length ? HIST[i + 1][0] : 2026.6).toFixed(1)}`;
	}
	el('path', { d: d + `V${yOf(0)}Z`, fill: '#4d7ea8', 'fill-opacity': 0.18 }, svg);
	el('path', { d, fill: 'none', stroke: '#4d7ea8', 'stroke-width': 1.4 }, svg);
	for (const [year, f] of HIST) el('circle', { cx: xOf(year), cy: yOf(f), r: 1.8, fill: '#8ab4dc' }, svg);
	text(svg, xOf(1942) + 3, yOf(0.012) - 4, 'Selberg 1942: > 0', { 'font-size': 7, fill: '#8a8fa8' });
	text(svg, xOf(1974) - 2, yOf(0.3474) - 4, 'Levinson 34.7%', { 'font-size': 7, fill: '#8a8fa8', 'text-anchor': 'end' });
	text(svg, xOf(1989) - 2, yOf(0.4088) - 4, 'Conrey 40.9%', { 'font-size': 7, fill: '#8a8fa8', 'text-anchor': 'end' });
	text(svg, xOf(2020) - 2, yOf(0.4173) + 10, '41.73% (2020)', { 'font-size': 7, fill: '#8ab4dc', 'text-anchor': 'end' });

	// The 2026 jump
	const XJ = xOf(2026.6);
	const bar = el('rect', { x: XJ - 4, width: 8, fill: '#f2c14e', 'fill-opacity': 0.85, rx: 1 }, svg);
	const value = text(svg, 312, 70, '', { 'text-anchor': 'end', fill: '#f2c14e', 'font-size': 15 });
	const year = text(svg, 312, 84, '', { 'text-anchor': 'end', fill: '#f2c14e' });
	text(svg, 312, 112, 'zeros of ζ', { 'text-anchor': 'end', 'font-size': 8 });
	text(svg, 312, 123, 'proven on', { 'text-anchor': 'end', 'font-size': 8 });
	text(svg, 312, 134, 'Re s = ½', { 'text-anchor': 'end', 'font-size': 8 });
	text(svg, 10, 15, 'proven share of zeros on the critical line', { 'font-size': 8.5 });

	const F0 = 0.417293, F1 = 0.6725;
	return (time) => {
		const t = time % 9;
		const g = smooth(Math.min(1, Math.max(0, (t - 1.2) / 2.2)));
		const f = F0 + (F1 - F0) * g;
		bar.setAttribute('y', yOf(f).toFixed(1));
		bar.setAttribute('height', (yOf(F0) - yOf(f)).toFixed(1));
		bar.setAttribute('fill-opacity', (g > 0 ? 0.85 : 0).toFixed(2));
		value.textContent = `${(f * 100).toFixed(2)}%`;
		year.textContent = g > 0 ? '2026' : 'by 2020';
		value.setAttribute('fill', g > 0 ? '#f2c14e' : '#8ab4dc');
		year.setAttribute('fill', g > 0 ? '#f2c14e' : '#8ab4dc');
	};
};
