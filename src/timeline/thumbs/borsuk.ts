import { createSvg, el, smooth, text, type Thumb } from '../../overview/thumbs/svg';

// Borsuk's question (1933): can every bounded set in Rⁿ be cut into n + 1
// pieces of smaller diameter? Left: the plane case, a unit disk (diameter 2)
// cut into three 120° sectors, each of diameter √3 < 2. Right: the lowest
// dimension in which a counterexample is known, on a log scale, by year.
export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const cx = 74, cy = 98, R = 54;

	// Whole disk with a sweeping diameter: every direction has width 2
	const whole = el('g', {}, svg);
	el('circle', { cx, cy, r: R, fill: '#4d7ea8', 'fill-opacity': 0.25, stroke: '#4d7ea8', 'stroke-width': 1.2 }, whole);
	const diameter = el('line', { stroke: '#e2574c', 'stroke-width': 1.4 }, whole);

	// Three sectors, each with its diameter: the chord between its corners, length √3 R
	const HUES = ['#e2574c', '#f2c14e', '#5fad56'];
	const sectors = HUES.map((color, k) => {
		const a0 = -Math.PI / 2 + (k * 2 * Math.PI) / 3 + Math.PI / 6;
		const a1 = a0 + (2 * Math.PI) / 3;
		const g = el('g', {}, svg);
		const p0 = [R * Math.cos(a0), R * Math.sin(a0)];
		const p1 = [R * Math.cos(a1), R * Math.sin(a1)];
		el('path', { d: `M0 0L${p0[0].toFixed(2)} ${p0[1].toFixed(2)}A${R} ${R} 0 0 1 ${p1[0].toFixed(2)} ${p1[1].toFixed(2)}Z`, fill: color, 'fill-opacity': 0.28, stroke: color, 'stroke-width': 1.1 }, g);
		el('line', { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: color, 'stroke-width': 1.3, 'stroke-dasharray': '3 2' }, g);
		const mid = (a0 + a1) / 2;
		return { g, dx: Math.cos(mid), dy: Math.sin(mid) };
	});
	const diskLabel = text(svg, 10, 16, '');
	const diamLabel = text(svg, 10, 172, '', { fill: '#e4e4ea' });

	// Lowest dimension with a known counterexample (log scale)
	const X0 = 176, X1 = 304, Y0 = 34, Y1 = 132;
	const Y_MIN = Math.log(40), Y_MAX = Math.log(2000);
	const xOf = (year: number): number => X0 + ((year - 1990) / (2028 - 1990)) * (X1 - X0);
	const yOf = (n: number): number => Y1 - ((Math.log(n) - Y_MIN) / (Y_MAX - Y_MIN)) * (Y1 - Y0);
	const DATA: [number, number][] = [
		[1993, 1325],
		[2003, 298],
		[2013, 65],
		[2013.6, 64],
		[2026.4, 63],
	];
	for (const n of [64, 100, 300, 1000]) {
		el('line', { x1: X0, x2: X1, y1: yOf(n), y2: yOf(n), stroke: '#24242e' }, svg);
		text(svg, X0 - 4, yOf(n) + 3, String(n), { 'text-anchor': 'end', 'font-size': 7, fill: '#5c5c6c' });
	}
	for (const year of [2000, 2010, 2020]) text(svg, xOf(year), Y1 + 10, String(year), { 'text-anchor': 'middle', 'font-size': 7, fill: '#5c5c6c' });
	text(svg, X0 - 22, 22, 'lowest n with a counterexample', { 'font-size': 7.5 });
	let d = '';
	let length = 0;
	DATA.forEach(([year, n], i) => {
		d += i === 0 ? `M${xOf(year)} ${yOf(n)}` : `H${xOf(year)}V${yOf(n)}`;
		if (i > 0) length += xOf(year) - xOf(DATA[i - 1][0]) + Math.abs(yOf(n) - yOf(DATA[i - 1][1]));
	});
	const step = el('path', { d, fill: 'none', stroke: '#8a8fa8', 'stroke-width': 1.3 }, svg);
	step.setAttribute('stroke-dasharray', `${length}`);
	for (const [year, n] of DATA.slice(0, -1)) el('circle', { cx: xOf(year), cy: yOf(n), r: 1.8, fill: '#8a8fa8' }, svg);
	text(svg, xOf(1993) + 4, yOf(1325) - 4, 'Kahn–Kalai', { 'font-size': 7, fill: '#6a6a7a' });
	const [ly, ln] = DATA[DATA.length - 1];
	const pulse = el('circle', { cx: xOf(ly), cy: yOf(ln), fill: 'none', stroke: '#e2574c' }, svg);
	el('circle', { cx: xOf(ly), cy: yOf(ln), r: 2.6, fill: '#e2574c' }, svg);
	text(svg, 310, 160, 'R⁶³: 64 pieces', { 'text-anchor': 'end', fill: '#e2574c', 'font-size': 9.5 });
	text(svg, 310, 172, 'are not enough · 2026', { 'text-anchor': 'end', fill: '#e2574c', 'font-size': 9.5 });

	return (time) => {
		// 0..1: the disk splits apart and closes again
		const c = time % 9;
		const split = smooth(Math.min(1, Math.max(0, c < 4.5 ? c - 3 : 8.5 - c)));
		const a = time * 0.7;
		diameter.setAttribute('x1', (cx + R * Math.cos(a)).toFixed(1));
		diameter.setAttribute('y1', (cy + R * Math.sin(a)).toFixed(1));
		diameter.setAttribute('x2', (cx - R * Math.cos(a)).toFixed(1));
		diameter.setAttribute('y2', (cy - R * Math.sin(a)).toFixed(1));
		whole.setAttribute('opacity', Math.max(0, 1 - 2.5 * split).toFixed(2));
		for (const s of sectors) {
			const off = 9 * split;
			s.g.setAttribute('transform', `translate(${(cx + s.dx * off).toFixed(1)} ${(cy + s.dy * off).toFixed(1)})`);
			s.g.setAttribute('opacity', Math.min(1, 2.5 * split).toFixed(2));
		}
		diskLabel.textContent = split < 0.5 ? 'R²: a disk, diameter 2' : 'R²: 3 pieces suffice (Borsuk)';
		diamLabel.textContent = split < 0.5 ? 'diam = 2' : 'each piece: diam √3 ≈ 1.73 < 2';

		const draw = Math.min(1, (time % 10) / 4);
		step.setAttribute('stroke-dashoffset', (length * (1 - smooth(draw))).toFixed(1));
		const p = (time % 1.6) / 1.6;
		pulse.setAttribute('r', (3 + 7 * p).toFixed(1));
		pulse.setAttribute('stroke-opacity', (draw >= 1 ? 1 - p : 0).toFixed(2));
	};
};
