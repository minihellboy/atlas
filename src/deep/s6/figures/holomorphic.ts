import { el, text, view } from '../../../overview/thumbs/svg';
import { readout, slider, spacer, wideHost } from '../../figure';
import { ink, playback, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { cross7, dot, norm, proj, sub, type Vec } from '../math';

const W = 1100, H = 520;
const e = (i: number): Vec => Array.from({ length: 7 }, (_, j) => (j === i - 1 ? 1 : 0));

// Figure 4: a 2-sphere inside S⁶, cut out by a 3-dimensional subspace W of
// Im 𝕆. At each point x, a tangent vector v (gold) is turned by the
// octonionic J into x × v; its part inside W is drawn green, the part that
// leaves W as a red spike along the normal.
export function holomorphicFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 4',
		'Where J keeps a sphere, and where it tears it off',
		`Take three orthonormal imaginary octonions ${tex`a, b, c`} spanning ${tex`W`}; their unit sphere is a 2-sphere inside ${tex`S^6`}. At each point ${tex`x`} the gold arrow is a tangent vector ${tex`v`}, the green arrow the part of ${tex`J_x v = x \times v`} that stays in ${tex`W`}, and the red spike's length the part that leaves. When ${tex`W`} is spanned by a line of the Fano plane (${tex`e_1, e_2, e_4`}), it is a copy of ${tex`\operatorname{Im}\mathbb{H}`}, ${tex`J`} keeps every tangent plane, and the sphere is a <b>holomorphic curve</b>: the Riemann sphere sitting inside ${tex`S^6`}. Turn ${tex`c`} towards ${tex`e_3`} and the sphere becomes <b>totally real</b> at ${tex`90°`}: ${tex`J`} sends every tangent vector straight out of ${tex`W`}. In between, part of each ${tex`Jv`} stays and part leaves.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A 2-sphere in S⁶ with J applied' }, wideHost(fig.body, 640));
	const cx = 330, cy = 265, R = 200;
	el('circle', { cx, cy, r: R, fill: '#151520', stroke: '#2e2e3e' }, svg);
	const gold = el('path', { stroke: ink.gold, 'stroke-width': 1.6, fill: 'none' }, svg);
	const green = el('path', { stroke: ink.green, 'stroke-width': 1.8, fill: 'none' }, svg);
	const red = el('path', { stroke: ink.red, 'stroke-width': 2.2, fill: 'none', 'stroke-linecap': 'round' }, svg);
	const RX = 640;
	const info = el('g', {}, svg);

	// Fibonacci points on the sphere in W-coordinates
	const N = 180;
	const pts: Vec[] = [];
	for (let i = 0; i < N; i++) {
		const z = 1 - (2 * (i + 0.5)) / N;
		const r = Math.sqrt(1 - z * z);
		const phi = i * Math.PI * (3 - Math.sqrt(5));
		pts.push([r * Math.cos(phi), z, r * Math.sin(phi)]);
	}
	const A: Vec = [0.3, 0.85, 0.42]; // the field is the tangential part of A

	let s = 0, yaw = 0.6;
	const presets: [string, number][] = [['e₁, e₂, e₄: a Fano line', 0], ['halfway', Math.PI / 4], ['e₁, e₂, e₃: totally real', Math.PI / 2]];
	const out = readout(fig.controls);

	function draw(): void {
		const basis = [e(1), e(2), e(4).map((t, k) => Math.cos(s) * t + Math.sin(s) * e(3)[k])];
		const toR7 = (u: Vec): Vec => basis[0].map((_, k) => u[0] * basis[0][k] + u[1] * basis[1][k] + u[2] * basis[2][k]);
		const toW = (w: Vec): Vec => basis.map((b) => dot(b, w));
		let dg = '', dn = '', dr = '';
		let kept = 0, total = 0;
		const p0 = [0, 0, 0], p1 = [0, 0, 0];
		for (const u of pts) {
			const x = toR7(u);
			const v = proj(x, toR7(A));
			if (norm(v) < 1e-3) continue;
			const Jv = cross7(x, v);
			const inW = toW(Jv);
			const outW = norm(sub(Jv, toR7(inW)));
			kept += norm(inW);
			total += norm(Jv);
			view(u[0], u[1], u[2], yaw, 0.35, p0);
			if (p0[2] < 0.02) continue;
			const L = 0.17;
			const X = (q: number[]): string => `${(cx + R * q[0]).toFixed(1)},${(cy - R * q[1]).toFixed(1)}`;
			const vW = toW(v);
			view(u[0] + L * vW[0], u[1] + L * vW[1], u[2] + L * vW[2], yaw, 0.35, p1);
			dg += `M${X(p0)}L${X(p1)}`;
			view(u[0] + L * inW[0], u[1] + L * inW[1], u[2] + L * inW[2], yaw, 0.35, p1);
			if (norm(inW) > 0.02) dn += `M${X(p0)}L${X(p1)}`;
			if (outW > 0.02) {
				view(u[0] * (1 + L * outW), u[1] * (1 + L * outW), u[2] * (1 + L * outW), yaw, 0.35, p1);
				dr += `M${X(p0)}L${X(p1)}`;
			}
		}
		gold.setAttribute('d', dg);
		green.setAttribute('d', dn);
		red.setAttribute('d', dr);
		info.replaceChildren();
		const deg = (s * 180) / Math.PI;
		const lines: [string, string, number][] = [
			[`W = span(e₁, e₂, cos ${deg.toFixed(0)}° e₄ + sin ${deg.toFixed(0)}° e₃)`, ink.text, 16],
			['● v, a tangent field', ink.gold, 14],
			['● part of Jv inside W', ink.green, 14],
			['● part of Jv leaving W (normal spike)', ink.red, 14],
			[`average |P_W Jv| / |Jv| = ${(kept / total).toFixed(4)}`, ink.text, 15],
			[deg < 0.5 ? 'J preserves every tangent plane: a holomorphic sphere' : deg > 89.5 ? 'J v ⊥ W for every v: a totally real sphere' : 'neither', deg < 0.5 ? ink.green : deg > 89.5 ? ink.red : ink.muted, 14],
		];
		lines.forEach(([t, c, f], k) => text(info, RX, 90 + k * 34, t, { 'font-size': f, fill: c }));
		out.textContent = `e₁ × e₂ = e₄ lies in W only for the Fano line; for W = span(e₁, e₂, e₃) every product of two of a, b, c is orthogonal to W`;
	}
	select(fig.controls, 'W', presets.map((p) => p[0]), (i) => {
		s = presets[i][1];
		ang.value = String(s);
		ang.dispatchEvent(new Event('input'));
	});
	const ang = slider(fig.controls, 'turn c', { min: 0, max: Math.PI / 2, step: Math.PI / 180, value: 0, format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°` }, (v) => {
		s = v;
		draw();
	});
	spacer(fig.controls);
	playback(fig.controls, fig.root, (dt) => {
		yaw += dt * 0.3;
		draw();
	});
	draw();
}
