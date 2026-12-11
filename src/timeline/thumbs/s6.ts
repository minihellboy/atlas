import { createSvg, el, text, view, type Thumb } from '../../overview/thumbs/svg';

// The almost complex structure of S² ⊂ R³ = Im H: J_x(v) = x × v rotates each
// tangent vector by 90° in its tangent plane, and J² = −1. The arrows are a
// tangent field v (projection of a fixed vector, vanishing at two poles, as
// the hairy ball theorem demands) turned by cos θ · v + sin θ · Jv, θ sweeping
// 0 → 90° → 180°. The same formula with the octonion product on Im O = R⁷
// gives the almost complex structure of S⁶, which is not integrable; whether
// S⁶ has any integrable one is Hopf's question.
export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const cx = 92, cy = 92, R = 72;
	const defs = el('defs', {}, svg);
	const grad = el('radialGradient', { id: 's6shade', cx: '38%', cy: '34%', r: '75%' }, defs);
	el('stop', { offset: '0%', 'stop-color': '#2b3a5c' }, grad);
	el('stop', { offset: '100%', 'stop-color': '#0f1422' }, grad);
	el('circle', { cx, cy, r: R, fill: 'url(#s6shade)', stroke: '#3a4a6c', 'stroke-width': 1 }, svg);
	const vPath = el('path', { stroke: '#f2c14e', 'stroke-width': 1.2, fill: 'none', 'stroke-linecap': 'round' }, svg);
	const heads = el('path', { fill: '#f2c14e' }, svg);
	const bases = el('path', { fill: '#f2c14e', 'fill-opacity': 0.6 }, svg);

	// Fibonacci points on the sphere
	const N = 150;
	const P: number[][] = [];
	for (let i = 0; i < N; i++) {
		const z = 1 - (2 * (i + 0.5)) / N;
		const r = Math.sqrt(1 - z * z);
		const phi = i * Math.PI * (3 - Math.sqrt(5));
		P.push([r * Math.cos(phi), z, r * Math.sin(phi)]);
	}
	const A = [0.25, 0.9, 0.35]; // the field is the tangential part of A

	const angleLabel = text(svg, 10, 15, '', { fill: '#e4e4ea', 'font-size': 9 });
	const RX = 182;
	text(svg, RX, 36, 'J_x(v) = x × v, J² = −1', { 'font-size': 8, fill: '#f2c14e' });
	text(svg, RX, 60, 'S²: complex ✓', { 'font-size': 9, fill: '#5fad56' });
	text(svg, RX, 72, '(Riemann sphere)', { 'font-size': 7.5, fill: '#6a6a7a' });
	text(svg, RX, 94, 'S⁶: almost complex', { 'font-size': 9, fill: '#8ab4dc' });
	text(svg, RX, 106, '(octonions: x · v)', { 'font-size': 7.5, fill: '#6a6a7a' });
	text(svg, RX, 128, 'S⁶: complex, 2026', { 'font-size': 9, fill: '#5fad56' });
	text(svg, RX, 140, '(tori over P¹, not this J)', { 'font-size': 7.5, fill: '#6a6a7a' });
	text(svg, RX, 170, 'picture: S² only', { 'font-size': 7.5, fill: '#5c5c6c' });

	const a: number[] = [0, 0, 0];
	const b: number[] = [0, 0, 0];
	return (time) => {
		const yaw = time * 0.25, pitch = 0.35;
		// θ: hold at 0, 90°, 180°, then back
		const cyc = (time / 1.6) % 4;
		const stage = Math.floor(cyc);
		const f = Math.min(1, Math.max(0, (cyc - stage - 0.45) / 0.55));
		const ease = f * f * (3 - 2 * f);
		const targets = [0, 90, 180, 90];
		const th0 = targets[stage], th1 = targets[(stage + 1) % 4];
		const deg = th0 + (th1 - th0) * ease;
		const th = (deg * Math.PI) / 180;
		const ct = Math.cos(th), st = Math.sin(th);
		angleLabel.textContent = deg < 1 ? 'tangent field v' : deg > 179 ? 'J(Jv) = −v' : Math.abs(deg - 90) < 1 ? 'Jv: each arrow turned 90°' : `cos θ·v + sin θ·Jv, θ = ${deg.toFixed(0)}°`;

		let dv = '', dh = '', db = '';
		for (const x of P) {
			const d = x[0] * A[0] + x[1] * A[1] + x[2] * A[2];
			const v = [A[0] - d * x[0], A[1] - d * x[1], A[2] - d * x[2]];
			const jv = [x[1] * v[2] - x[2] * v[1], x[2] * v[0] - x[0] * v[2], x[0] * v[1] - x[1] * v[0]];
			const w = [ct * v[0] + st * jv[0], ct * v[1] + st * jv[1], ct * v[2] + st * jv[2]];
			const L = 0.2;
			view(x[0], x[1], x[2], yaw, pitch, a);
			view(x[0] + L * w[0], x[1] + L * w[1], x[2] + L * w[2], yaw, pitch, b);
			const x0 = cx + R * a[0], y0 = cy - R * a[1];
			const x1 = cx + R * b[0], y1 = cy - R * b[1];
			if (a[2] < 0.05) continue;
			dv += `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`;
			db += `M${(x0 + 1.1).toFixed(1)} ${y0.toFixed(1)}a1.1 1.1 0 1 0 -2.2 0a1.1 1.1 0 1 0 2.2 0`;
			const dx = x1 - x0, dy = y1 - y0;
			const len = Math.hypot(dx, dy);
			if (len > 2) {
				const ux = dx / len, uy = dy / len;
				dh += `M${x1.toFixed(1)} ${y1.toFixed(1)}L${(x1 - 3 * ux - 1.6 * uy).toFixed(1)} ${(y1 - 3 * uy + 1.6 * ux).toFixed(1)}L${(x1 - 3 * ux + 1.6 * uy).toFixed(1)} ${(y1 - 3 * uy - 1.6 * ux).toFixed(1)}Z`;
			}
		}
		vPath.setAttribute('d', dv);
		heads.setAttribute('d', dh);
		bases.setAttribute('d', db);
	};
};
