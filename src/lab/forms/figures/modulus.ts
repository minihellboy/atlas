import { readout, slider, wideHost } from '../../../deep/figure';
import { ink, studyFigure } from '../../../deep/study';
import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { type StarKind, torusEnergies, torusModulus } from '../dec';

const W = 1100, H = 430;
const NS = [6, 8, 12, 16, 24, 32, 44];
const COLOR: Record<StarKind, string> = { cotan: ink.green, barycentric: ink.red };

// Figure 1: the harmonic forms of a torus of revolution know its conformal
// shape. Their energies form a 2×2 Gram matrix; read as a lattice, it is the
// flat torus the surface is conformal to. The cotan star converges to the
// exact rectangle (error ~ h²); the barycentric star, always positive and
// fine for topology, converges to a sheared one.
export function modulusFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'Harmonic forms know the shape of the torus',
		`Every torus of revolution with radii ${tex`R > r`} can be flattened, by an angle-preserving map, onto a rectangle with sides ${tex`2\pi`} and ${tex`2\pi\,r/\sqrt{R^2 - r^2}`}. Take the closed 1-forms ${tex`du/2\pi`} and ${tex`dv/2\pi`} (period 1 around one generator, 0 around the other), remove their exact parts, and measure the energies ${tex`E_u, E_v`} and the inner product ${tex`c`} of the harmonic forms that remain. The smooth answer is ${tex`E_u = 1/E_v = r/\sqrt{R^2 - r^2}`} and ${tex`c = 0`}, and the lattice ${tex`\tau = (-c + i)/E_v`} is the flattened rectangle. <b>Left:</b> the relative error in ${tex`E_u`} as the mesh is refined, for two choices of the diagonal Hodge star. <b>Right:</b> the lattice each one sees. The <span style="color:${ink.green}">cotan star</span> converges like ${tex`h^2`}. The <span style="color:${ink.red}">barycentric star</span> is always positive, which makes it safe for the stage above, but its dual edges are not perpendicular to the primal ones: on this mesh, where every diagonal leans the same way, it converges to a <i>sheared</i> torus. Topology is the same for any star; geometry is in the star. (Wardetzky, Mathur, Kälberer and Grinspun call this the <i>no free lunch</i> theorem for discrete Laplacians.)`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Convergence of the discrete conformal modulus of a torus' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let ratio = 0.38, n = 16;
	slider(fig.controls, 'r / R', { min: 0.15, max: 0.85, step: 0.01, value: ratio, format: (v) => v.toFixed(2) }, (v) => (ratio = v)).addEventListener('change', () => draw());
	slider(fig.controls, 'mesh n', { min: 6, max: 44, step: 1, value: n }, (v) => (n = v)).addEventListener('change', () => draw());

	function draw(): void {
		g.replaceChildren();
		const R = 1, r = ratio, m = torusModulus(R, r);
		const series = (['cotan', 'barycentric'] as StarKind[]).map((kind) => ({ kind, pts: NS.map((k) => ({ n: k, ...torusEnergies(k, R, r, kind) })) }));
		const here = (['cotan', 'barycentric'] as StarKind[]).map((kind) => ({ kind, ...torusEnergies(n, R, r, kind) }));

		// Left: log-log error plot
		const X0 = 90, X1 = 560, Y0 = 370, Y1 = 40;
		const lx = (k: number): number => X0 + ((X1 - X0) * Math.log(k / NS[0])) / Math.log(NS[NS.length - 1] / NS[0]);
		const errs = series.flatMap((s) => s.pts.map((p) => Math.abs(p.eu - m) / m));
		const lo = Math.floor(Math.log10(Math.max(1e-7, Math.min(...errs)))), hi = Math.ceil(Math.log10(Math.max(...errs)));
		const ly = (e: number): number => Y0 - ((Y0 - Y1) * (Math.log10(Math.max(e, 10 ** lo)) - lo)) / Math.max(1, hi - lo);
		el('rect', { x: X0, y: Y1, width: X1 - X0, height: Y0 - Y1, fill: '#12121a', stroke: '#2c2c38' }, g);
		for (let p = lo; p <= hi; p++) {
			el('line', { x1: X0, x2: X1, y1: ly(10 ** p), y2: ly(10 ** p), stroke: '#22222c' }, g);
			text(g, X0 - 8, ly(10 ** p) + 4, `1e${p}`, { 'font-size': 12, 'text-anchor': 'end' });
		}
		for (const k of NS) text(g, lx(k), Y0 + 18, `${k}`, { 'font-size': 12, 'text-anchor': 'middle' });
		text(g, (X0 + X1) / 2, Y0 + 40, 'mesh n (2n × n quads around the torus)', { 'font-size': 13, 'text-anchor': 'middle' });
		text(g, X0, Y1 - 12, 'relative error of Eᵤ against r/√(R² − r²)', { 'font-size': 13, fill: ink.text });
		// an h² guide through the first cotan point
		const c0 = Math.abs(series[0].pts[0].eu - m) / m;
		el('path', { d: `M${lx(NS[0])},${ly(c0)}L${lx(NS[NS.length - 1])},${ly(c0 * (NS[0] / NS[NS.length - 1]) ** 2)}`, stroke: '#55556a', 'stroke-dasharray': '4 4', fill: 'none' }, g);
		text(g, lx(NS[NS.length - 1]) - 4, ly(c0 * (NS[0] / NS[NS.length - 1]) ** 2) - 8, 'slope h²', { 'font-size': 11, 'text-anchor': 'end', fill: '#77778a' });
		for (const s of series) {
			const d = s.pts.map((p, i) => `${i ? 'L' : 'M'}${lx(p.n).toFixed(1)},${ly(Math.abs(p.eu - m) / m).toFixed(1)}`).join('');
			el('path', { d, stroke: COLOR[s.kind], 'stroke-width': 2.4, fill: 'none' }, g);
			for (const p of s.pts) el('circle', { cx: lx(p.n), cy: ly(Math.abs(p.eu - m) / m), r: p.n === n ? 6 : 3.5, fill: COLOR[s.kind] }, g);
		}
		text(g, X1 - 10, Y1 + 22, '● cotan', { 'font-size': 13, fill: ink.green, 'text-anchor': 'end' });
		text(g, X1 - 10, Y1 + 42, '● barycentric', { 'font-size': 13, fill: ink.red, 'text-anchor': 'end' });

		// Right: the lattices, with the longitude as the unit
		const ox = 680, oy = 330;
		const taus = [[0, m], ...here.map((h) => [-h.cross / h.ev, 1 / h.ev])];
		const unit = Math.min(330, 400 / (1 + Math.max(...taus.map(([a]) => Math.abs(a)))), 270 / Math.max(...taus.map(([, b]) => b)));
		const lattice = (tau: [number, number], stroke: string, dash = ''): void => {
			const [a, b] = tau;
			const pts = [[0, 0], [1, 0], [1 + a, b], [a, b]].map(([x, y]) => `${(ox + unit * x).toFixed(1)},${(oy - unit * y).toFixed(1)}`);
			el('polygon', { points: pts.join(' '), fill: dash ? 'none' : stroke, 'fill-opacity': dash ? 0 : 0.08, stroke, 'stroke-width': 2.2, 'stroke-dasharray': dash }, g);
		};
		text(g, ox, Y1 - 12, 'the flat torus each star sees', { 'font-size': 13, fill: ink.text });
		lattice([0, m], '#e4e4ee', '6 5');
		for (const h of here) lattice([-h.cross / h.ev, 1 / h.ev], COLOR[h.kind]);
		const tauStr = (re: number, im: number): string => `${re < 0 ? '−' : ''}${Math.abs(re).toFixed(4)} + ${im.toFixed(4)} i`;
		text(g, ox, oy + 30, `exact       τ = ${tauStr(0, m)}`, { 'font-size': 12, fill: ink.text });
		here.forEach((h, i) => text(g, ox, oy + 50 + 20 * i, `${h.kind.padEnd(12)}τ = ${tauStr(-h.cross / h.ev, 1 / h.ev)}`, { 'font-size': 12, fill: COLOR[h.kind] }));
		const cot = here[0], bar = here[1];
		out.textContent = `n = ${n}: Eᵤ = ${cot.eu.toFixed(6)} (cotan), ${bar.eu.toFixed(6)} (barycentric), exact ${m.toFixed(6)} · Eᵤ·Eᵥ − c² = ${(cot.eu * cot.ev - cot.cross ** 2).toFixed(4)} and ${(bar.eu * bar.ev - bar.cross ** 2).toFixed(4)} (1 in the limit for a consistent star)${cot.negative ? ` · ${cot.negative} cotan weights ≤ 0` : ''}`;
	}
	draw();
}
