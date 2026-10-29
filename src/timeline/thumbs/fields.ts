import { createSvg, el, text, type Thumb } from '../../overview/thumbs/svg';

// The four 2026 Fields Medals as four small panels, each an illustration of
// the subject, not of the proof: hard spheres (Deng, Boltzmann from Newton),
// a needle turning in a deltoid (Wang, Kakeya), special points in the modular
// fundamental domain (Tsimerman, André–Oort) and a cylinder of circles between
// two orbits (Pardon, holomorphic curves)
export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const PW = 152, PH = 72, X = [6, 162], Y = [24, 102];
	const panel = (i: number, name: string, what: string): [number, number] => {
		const x = X[i % 2], y = Y[i >> 1];
		el('rect', { x, y, width: PW, height: PH, rx: 4, fill: '#121219', stroke: '#2a2a36' }, svg);
		text(svg, x + 6, y + PH - 6, name, { 'font-size': 8, fill: '#e8c46a' });
		text(svg, x + PW - 6, y + PH - 6, what, { 'font-size': 7.5, 'text-anchor': 'end' });
		return [x, y];
	};
	text(svg, 8, 14, 'Fields Medals 2026 · Philadelphia', { 'font-size': 9, fill: '#e4e4ea' });

	// Deng: elastic spheres in a box
	const [dx, dy] = panel(0, 'Deng', 'hard spheres → Boltzmann');
	const balls = Array.from({ length: 9 }, (_, i) => ({ x: 10 + ((i * 37) % 120), y: 8 + ((i * 23) % 40), vx: Math.cos(i * 2.4) * 34, vy: Math.sin(i * 2.4) * 34, c: el('circle', { r: 3.2, fill: `hsl(${200 + i * 14} 70% 62%)` }, svg) }));
	// Wang: unit needle sliding round a deltoid
	const [wx, wy] = panel(1, 'Wang', 'Kakeya in R³');
	const R = 10.5, cx = wx + 40, cy = wy + 32;
	const delt = Array.from({ length: 121 }, (_, k) => {
		const t = (k / 120) * Math.PI * 2;
		return `${cx + R * (2 * Math.cos(t) + Math.cos(2 * t))},${cy + R * (2 * Math.sin(t) - Math.sin(2 * t))}`;
	}).join(' ');
	el('polyline', { points: delt, fill: 'rgba(111,179,242,0.08)', stroke: '#3e5a7a' }, svg);
	const trail = el('g', {}, svg);
	const needle = el('line', { stroke: '#f2f2f8', 'stroke-width': 1.6 }, svg);
	// Tsimerman: |Re τ| ≤ 1/2, |τ| ≥ 1 with a few CM points
	const [tx, ty] = panel(2, 'Tsimerman', 'André–Oort');
	const S = 26, ox = tx + 76, oy = ty + 68;
	const arc = Array.from({ length: 41 }, (_, k) => {
		const a = Math.PI / 3 + (k / 40) * (Math.PI / 3);
		return `${ox + S * Math.cos(a)},${oy - S * Math.sin(a)}`;
	}).join(' ');
	el('polyline', { points: `${ox - S / 2},${ty + 6} ${arc.split(' ').reverse().join(' ')} ${ox + S / 2},${ty + 6}`, fill: 'rgba(232,196,106,0.06)', stroke: '#6a5626' }, svg);
	// τ for discriminants −3, −4, −7, −8, −11, −15, −20, −24 (reduced forms)
	const cm: [number, number][] = [[-0.5, 0.866], [0, 1], [0.5, 1.323], [0, 1.414], [0.5, 1.658], [0.5, 1.936], [0, 2.236], [0, 2.449]];
	const dots = cm.map(() => el('circle', { r: 1.8, fill: '#e8c46a' }, svg));
	// Pardon: a cylinder of circles between two orbits
	const [px, py] = panel(3, 'Pardon', 'holomorphic curves');
	const rings = Array.from({ length: 9 }, () => el('ellipse', { fill: 'none', stroke: '#b48cf2', 'stroke-opacity': 0.7 }, svg));

	let last = 0;
	return (time) => {
		const dt = Math.min(0.05, time - last || 0.03);
		last = time;
		for (const b of balls) {
			b.x += b.vx * dt;
			b.y += b.vy * dt;
			if (b.x < 4 || b.x > PW - 4) b.vx *= -1;
			if (b.y < 4 || b.y > PH - 18) b.vy *= -1;
			b.x = Math.min(PW - 4, Math.max(4, b.x));
			b.y = Math.min(PH - 18, Math.max(4, b.y));
			b.c.setAttribute('cx', String(dx + b.x));
			b.c.setAttribute('cy', String(dy + b.y));
		}

		// Tangent segments of the deltoid all have length 4R; the one at parameter t
		// has its midpoint at R(cos t, sin t) and direction (−cos t/2, sin t/2), so
		// the needle turns by π while t runs once round
		const t = time * 0.5;
		const ux = -Math.cos(t / 2), uy = Math.sin(t / 2);
		const mx = cx + R * Math.cos(t), my = cy + R * Math.sin(t);
		needle.setAttribute('x1', String(mx + 2 * R * ux));
		needle.setAttribute('y1', String(my + 2 * R * uy));
		needle.setAttribute('x2', String(mx - 2 * R * ux));
		needle.setAttribute('y2', String(my - 2 * R * uy));
		if (trail.childNodes.length > 24) trail.firstChild!.remove();
		el('line', { x1: mx + 2 * R * ux, y1: my + 2 * R * uy, x2: mx - 2 * R * ux, y2: my - 2 * R * uy, stroke: '#6fb3f2', 'stroke-opacity': 0.25 }, trail);

		const shown = Math.floor(time * 1.2) % (cm.length + 3);
		cm.forEach(([re, im], k) => {
			dots[k].setAttribute('cx', String(ox + S * re));
			dots[k].setAttribute('cy', String(oy - S * im));
			dots[k].setAttribute('opacity', k < shown ? '1' : '0.12');
		});

		rings.forEach((r, k) => {
			const s = k / (rings.length - 1);
			const phase = (s + time * 0.15) % 1;
			const x = px + 22 + phase * 108;
			const rad = 6 + 16 * Math.sin(Math.PI * phase) ** 2 + 4 * (1 - phase);
			r.setAttribute('cx', String(x));
			r.setAttribute('cy', String(py + 30));
			r.setAttribute('rx', String(rad * 0.32));
			r.setAttribute('ry', String(rad));
		});
	};
};
