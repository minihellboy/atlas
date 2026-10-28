import { createSvg, el, pathD, text, type Thumb } from '../../overview/thumbs/svg';

// Forced finite-time blowup, schematically: a profile that sharpens
// self-similarly, ω(x, t) = (T − t)⁻¹ Ω(x / (T − t)), while the force stays
// smooth. Right: ‖ω‖∞ = 1/(T − t) and the Beale–Kato–Majda integral
// ∫‖ω‖∞ dt = −log(T − t), whose divergence is what "blowup" means.
export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const clip = el('clipPath', { id: 'blowup-clip' }, el('defs', {}, svg));
	el('rect', { x: 10, y: 24, width: 148, height: 132 }, clip);

	const L = { x0: 10, x1: 158, base: 120 };
	const R = { x0: 182, x1: 308, y0: 50, y1: 132 };
	el('line', { x1: L.x0, x2: L.x1, y1: L.base, y2: L.base, stroke: '#3a3a48' }, svg);
	el('line', { x1: R.x0, x2: R.x1, y1: R.y1, y2: R.y1, stroke: '#3a3a48' }, svg);
	el('line', { x1: R.x0, x2: R.x0, y1: R.y0, y2: R.y1, stroke: '#3a3a48' }, svg);
	el('line', { x1: R.x1 - 6, x2: R.x1 - 6, y1: R.y0, y2: R.y1, stroke: '#f07a6e', 'stroke-dasharray': '2 3' }, svg);
	text(svg, R.x1 - 6, R.y1 + 9, 'T*', { 'text-anchor': 'middle', fill: '#f07a6e', 'font-size': 8 });
	text(svg, R.x0, R.y1 + 9, 't = 0', { 'font-size': 7.5, fill: '#5c5c6c' });

	const trails = el('g', { 'clip-path': 'url(#blowup-clip)', fill: 'none' }, svg);
	const profile = el('path', { fill: 'none', stroke: '#f2c14e', 'stroke-width': 1.6, 'clip-path': 'url(#blowup-clip)' }, svg);
	const force = el('path', { fill: 'none', stroke: '#5fd3a6', 'stroke-width': 1.2 }, svg);
	const norm = el('path', { fill: 'none', stroke: '#f07a6e', 'stroke-width': 1.4 }, svg);

	text(svg, 10, 15, 'vorticity profile, rescaling', { 'font-size': 8.5, fill: '#d6d6e0' });
	text(svg, R.x0, 32, '‖ω‖∞ ~ 1/(T* − t)', { 'font-size': 8, fill: '#f07a6e' });
	text(svg, R.x0, 43, 'force: smooth', { 'font-size': 8, fill: '#5fd3a6' });
	const clock = text(svg, 10, 152, '', { 'font-size': 8 });
	const bkm = text(svg, R.x0, 152, '', { 'font-size': 8.5, fill: '#e4e4ea' });
	text(svg, 10, 173, 'schematic: Euler, smooth force, Lean-checked (Buckmaster–Alpöge)', { 'font-size': 7.5, fill: '#5c5c6c' });

	const T = 1;
	const RUN = 7;
	const HOLD = 1.8;
	const omega = (s: number): number => s * Math.exp(-s * s); // odd profile: a vortex pair in cross-section
	const xs = new Float64Array(240);

	const profileD = (tau: number): string => {
		const cx = (L.x0 + L.x1) / 2;
		for (let i = 0; i < 120; i++) {
			const x = L.x0 + (i / 119) * (L.x1 - L.x0);
			const s = (x - cx) / (40 * tau);
			xs[2 * i] = x;
			xs[2 * i + 1] = L.base - (34 / Math.sqrt(tau)) * omega(s) * 1.6;
		}
		return pathD(xs.subarray(0, 240));
	};
	const tx = (t: number): number => R.x0 + (t / T) * (R.x1 - 6 - R.x0);
	const ny = (v: number): number => Math.max(R.y0 - 4, R.y1 - (v / 30) * (R.y1 - R.y0));

	let lastTrail = -1;
	return (time) => {
		const c = time % (RUN + HOLD);
		const t = Math.min(c / RUN, 1) ** 0.35 * 0.995 * T;
		const tau = T - t;
		const k = Math.floor((c / RUN) * 10);
		if (k < lastTrail) trails.replaceChildren();
		if (k !== lastTrail && k < 10) el('path', { d: profileD(tau), stroke: `hsl(${40 - k * 4} 80% ${30 + k * 3}%)`, 'stroke-opacity': 0.35 }, trails);
		lastTrail = k;
		profile.setAttribute('d', profileD(tau));

		let n = '';
		let f = '';
		for (let i = 0; i <= 80; i++) {
			const s = (i / 80) * t;
			n += `${i ? 'L' : 'M'}${tx(s).toFixed(1)} ${ny(1 / (T - s)).toFixed(1)}`;
			f += `${i ? 'L' : 'M'}${tx(s).toFixed(1)} ${(R.y1 - 18 - 8 * Math.sin(5 * s) * Math.exp(-s)).toFixed(1)}`;
		}
		norm.setAttribute('d', n);
		force.setAttribute('d', f);
		clock.textContent = `T* − t = ${tau.toFixed(3)}`;
		bkm.textContent = `∫‖ω‖∞ dt = ${(-Math.log(tau)).toFixed(2)} → ∞`;
	};
};
