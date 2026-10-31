import { el, text } from '../../../overview/thumbs/svg';
import { button, readout } from '../../figure';
import { ink, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { add, curve, cubicR, mul, onCurve, pt, ptEq, qnum, qstr, realRootsR, type Curve, type Point } from '../math';
import { short } from './plot';

// Figure 1: the chord-and-tangent law on the real points, with exact
// rational arithmetic whenever both points sit on rational points

interface Setup {
	name: string;
	a: number;
	b: number;
	gens: Point[];
	torsion: Point[];
	xr: [number, number];
	yr: [number, number];
}

const SETUPS: Setup[] = [
	{ name: 'y² = x³ − 7x + 10 (rank 2)', a: -7, b: 10, gens: [pt(1, 2), pt(2, 2)], torsion: [null], xr: [-4.5, 6.5], yr: [-16, 16] },
	{ name: 'y² = x³ − 36x (rank 1, n = 6)', a: -36, b: 0, gens: [pt(-3, 9)], torsion: [null, pt(0, 0), pt(6, 0), pt(-6, 0)], xr: [-8, 22], yr: [-100, 100] },
];

type RP = { x: number; y: number; exact: Point };

export function chordFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'Chord and tangent',
		`Drag ${tex`P`} and ${tex`Q`}. The line through them meets the cubic in a third point (gold ring); reflecting it in the ${tex`x`}-axis gives ${tex`P + Q`} (red). When both points sit on rational points (snapping is on), the sum is computed in exact rational arithmetic and printed in full: a line with rational slope through two rational points meets the curve again at a rational point, because the three ${tex`x`}-coordinates sum to ${tex`\lambda^2`}. Bring ${tex`P`} onto ${tex`Q`} and the chord becomes the tangent; put ${tex`Q`} on the mirror image of ${tex`P`} and the line is vertical: it meets the curve at the point at infinity ${tex`O`}, the identity. The third point ${tex`R`} is only used for the associativity check, the one group axiom that is not obvious from the picture.`,
	);
	const W = 560, H = 400;
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Chord and tangent construction on an elliptic curve', style: 'touch-action:none;cursor:grab;max-width:760px;display:block;margin:0 auto' }, fig.body);
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	const assoc = readout(fig.controls);

	let S = SETUPS[0];
	let E: Curve = curve([S.a, S.b]);
	let rationals: RP[] = [];
	let snap = true;
	let P: RP, Q: RP, R: RP;
	const X = (x: number): number => 30 + ((x - S.xr[0]) / (S.xr[1] - S.xr[0])) * (W - 60);
	const Y = (y: number): number => 20 + ((S.yr[1] - y) / (S.yr[1] - S.yr[0])) * (H - 40);
	const Xinv = (sx: number): number => S.xr[0] + ((sx - 30) / (W - 60)) * (S.xr[1] - S.xr[0]);
	const Yinv = (sy: number): number => S.yr[1] - ((sy - 20) / (H - 40)) * (S.yr[1] - S.yr[0]);
	let samples: [number, number][] = [];

	function buildRationals(): void {
		const seen = new Map<string, RP>();
		const range = [-3, -2, -1, 0, 1, 2, 3];
		const combos: Point[] = [];
		if (S.gens.length === 2) for (const m of range) for (const n of range) combos.push(add(E, mul(E, m, S.gens[0]), mul(E, n, S.gens[1])));
		else for (const m of range) for (const t of S.torsion) combos.push(add(E, mul(E, m, S.gens[0]), t));
		for (const c of combos) {
			if (!c) continue;
			const x = qnum(c.x), y = qnum(c.y);
			if (x < S.xr[0] || x > S.xr[1] || y < S.yr[0] || y > S.yr[1]) continue;
			if (c.x.d > 1000n) continue;
			seen.set(qstr(c.x) + ',' + qstr(c.y), { x, y, exact: c });
		}
		rationals = [...seen.values()];
		// dense samples of the real locus for free dragging
		samples = [];
		for (let i = 0; i <= 3000; i++) {
			const x = S.xr[0] + ((S.xr[1] - S.xr[0]) * i) / 3000;
			const v = cubicR(S.a, S.b, x);
			if (v >= 0) samples.push([x, Math.sqrt(v)], [x, -Math.sqrt(v)]);
		}
		for (const r of realRootsR(S.a, S.b)) samples.push([r, 0]);
	}

	const find = (x: number, y: number): RP => rationals.reduce((best, r) => (Math.hypot(r.x - x, (r.y - y) / 6) < Math.hypot(best.x - x, (best.y - y) / 6) ? r : best));
	const pick = (k: string): RP => {
		const [x, y] = k.split(',').map(Number);
		return find(x, y);
	};

	function reset(): void {
		E = curve([S.a, S.b]);
		buildRationals();
		if (S.a === -7) {
			P = pick('1,2');
			Q = pick('2,2');
			R = pick('-2,4');
		} else {
			P = pick('-3,9');
			Q = pick('12,36');
			R = pick('-2,-8');
		}
		draw();
	}

	// float sum, for free points
	function sumF(p: RP, qq: RP): { x: number; y: number; ny: number; slope: number } | null {
		let slope: number;
		if (Math.abs(p.x - qq.x) < 1e-9) {
			if (Math.abs(p.y + qq.y) < 1e-9) return null;
			slope = (3 * p.x * p.x + S.a) / (2 * p.y);
		} else slope = (qq.y - p.y) / (qq.x - p.x);
		const x = slope * slope - p.x - qq.x;
		const ny = p.y + slope * (x - p.x);
		return { x, y: -ny, ny, slope };
	}

	function draw(): void {
		g.replaceChildren();
		el('line', { x1: X(S.xr[0]), x2: X(S.xr[1]), y1: Y(0), y2: Y(0), stroke: ink.line }, g);
		if (S.xr[0] < 0) el('line', { x1: X(0), x2: X(0), y1: Y(S.yr[0]), y2: Y(S.yr[1]), stroke: ink.line }, g);
		// the curve, by branches: sample x with y = ±√f
		const pathFor = (sign: number): string => {
			let d = '', pen = false;
			const roots = realRootsR(S.a, S.b);
			const xs: number[] = [];
			for (let i = 0; i <= 1200; i++) xs.push(S.xr[0] + ((S.xr[1] - S.xr[0]) * i) / 1200);
			xs.push(...roots, ...roots.flatMap((r) => [r + 1e-4, r + 1e-3, r + 0.01, r - 1e-4, r - 1e-3, r - 0.01]));
			xs.sort((u, v) => u - v);
			for (const x of xs) {
				const v = cubicR(S.a, S.b, x);
				if (v < -1e-9) {
					pen = false;
					continue;
				}
				const y = sign * Math.sqrt(Math.max(0, v));
				if (y < S.yr[0] || y > S.yr[1]) {
					pen = false;
					continue;
				}
				d += `${pen ? 'L' : 'M'}${X(x).toFixed(1)},${Y(y).toFixed(1)}`;
				pen = true;
			}
			return d;
		};
		el('path', { d: pathFor(1), fill: 'none', stroke: ink.blue, 'stroke-width': 2 }, g);
		el('path', { d: pathFor(-1), fill: 'none', stroke: ink.blue, 'stroke-width': 2 }, g);
		// the curve meets y = 0 at the real roots: join the two halves there
		if (snap) for (const r of rationals) el('circle', { cx: X(r.x), cy: Y(r.y), r: 2.2, fill: ink.muted, 'fill-opacity': 0.55 }, g);

		const s = sumF(P, Q);
		const lines: string[] = [];
		if (!s) {
			el('line', { x1: X(P.x), x2: X(P.x), y1: Y(S.yr[0]), y2: Y(S.yr[1]), stroke: ink.gold, 'stroke-width': 1.2 }, g);
			text(g, X(P.x) + 6, 34, 'vertical: P + Q = O', { 'font-size': 13, fill: ink.gold });
		} else {
			const xa = S.xr[0], xb = S.xr[1];
			el('line', { x1: X(xa), y1: Y(P.y + s.slope * (xa - P.x)), x2: X(xb), y2: Y(P.y + s.slope * (xb - P.x)), stroke: ink.gold, 'stroke-width': 1.2, 'stroke-opacity': 0.9 }, g);
			el('line', { x1: X(s.x), x2: X(s.x), y1: Y(s.ny), y2: Y(s.y), stroke: ink.red, 'stroke-dasharray': '4 3' }, g);
			el('circle', { cx: X(s.x), cy: Y(s.ny), r: 6, fill: 'none', stroke: ink.gold, 'stroke-width': 1.6 }, g);
			el('circle', { cx: X(s.x), cy: Y(s.y), r: 6, fill: ink.red }, g);
			text(g, X(s.x) + 9, Y(s.y) + (s.y > 0 ? -8 : 16), 'P + Q', { 'font-size': 13, fill: ink.red });
			if (s.x > S.xr[1] || Math.abs(s.y) > S.yr[1]) text(g, W - 34, H - 12, `P + Q is off the plot, at x ≈ ${s.x.toFixed(2)}`, { 'font-size': 13, fill: ink.red, 'text-anchor': 'end' });
		}
		el('circle', { cx: X(R.x), cy: Y(R.y), r: 5, fill: 'none', stroke: ink.green, 'stroke-width': 1.5 }, g);
		text(g, X(R.x) + 8, Y(R.y) - 6, 'R', { 'font-size': 13, fill: ink.green });
		for (const [p, name] of [
			[P, 'P'],
			[Q, 'Q'],
		] as [RP, string][]) {
			el('circle', { cx: X(p.x), cy: Y(p.y), r: 7, fill: ink.gold, stroke: '#0b0b0f', 'stroke-width': 1.5 }, g);
			text(g, X(p.x) - 8, Y(p.y) - 11, name, { 'font-size': 14, fill: ink.gold, 'text-anchor': 'end' });
		}
		// readouts
		const fmt = (T: Point): string => (T ? `(${short(qstr(T.x), 10)}, ${short(qstr(T.y), 10)})` : 'O');
		if (P.exact && Q.exact) {
			const sum = add(E, P.exact, Q.exact);
			lines.push(`P = ${fmt(P.exact)} · Q = ${fmt(Q.exact)} · P + Q = ${fmt(sum)} (exact; on the curve ${onCurve(E, sum) ? '✓' : '✗'})`);
		} else lines.push(`P = (${P.x.toFixed(4)}, ${P.y.toFixed(4)}) · Q = (${Q.x.toFixed(4)}, ${Q.y.toFixed(4)}) · P + Q = ${s ? `(${s.x.toFixed(4)}, ${s.y.toFixed(4)})` : 'O'} (floating point)`);
		out.textContent = lines.join('');
		if (P.exact && Q.exact && R.exact) {
			const lhs = add(E, add(E, P.exact, Q.exact), R.exact), rhs = add(E, P.exact, add(E, Q.exact, R.exact));
			assoc.textContent = `(P + Q) + R = ${fmt(lhs)} · P + (Q + R) = ${fmt(rhs)} · ${ptEq(lhs, rhs) ? '✓ equal, exactly' : '✗ differ'}`;
		} else {
			const f = (u: RP, v: RP): RP => {
				const z = sumF(u, v);
				return z ? { x: z.x, y: z.y, exact: null } : { x: NaN, y: NaN, exact: null };
			};
			const l = f(f(P, Q), R), r = f(P, f(Q, R));
			assoc.textContent = `associativity in floating point: |difference| = ${Math.hypot(l.x - r.x, l.y - r.y).toExponential(1)} (snap to rational points for an exact check)`;
		}
	}

	// dragging
	let drag: 'P' | 'Q' | 'R' | null = null;
	const toWorld = (ev: PointerEvent): [number, number] => {
		const m = svg.getScreenCTM()!.inverse();
		const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m);
		return [p.x, p.y];
	};
	svg.addEventListener('pointerdown', (ev) => {
		const [sx, sy] = toWorld(ev);
		const d = (p: RP): number => Math.hypot(X(p.x) - sx, Y(p.y) - sy);
		const cand: [number, 'P' | 'Q' | 'R'][] = [
			[d(P), 'P'],
			[d(Q), 'Q'],
			[d(R), 'R'],
		];
		cand.sort((u, v) => u[0] - v[0]);
		if (cand[0][0] < 30) {
			drag = cand[0][1];
			svg.setPointerCapture(ev.pointerId);
			svg.style.cursor = 'grabbing';
		}
	});
	svg.addEventListener('pointermove', (ev) => {
		if (!drag) return;
		const [sx, sy] = toWorld(ev);
		const wx = Xinv(sx), wy = Yinv(sy);
		let p: RP;
		if (snap || drag === 'R') p = find(wx, wy);
		else {
			let best = samples[0], bd = Infinity;
			for (const s of samples) {
				const dd = Math.hypot(X(s[0]) - sx, Y(s[1]) - sy);
				if (dd < bd) {
					bd = dd;
					best = s;
				}
			}
			p = { x: best[0], y: best[1], exact: null };
		}
		if (drag === 'P') P = p;
		else if (drag === 'Q') Q = p;
		else R = p;
		draw();
	});
	const end = (): void => {
		drag = null;
		svg.style.cursor = 'grab';
	};
	svg.addEventListener('pointerup', end);
	svg.addEventListener('pointercancel', end);

	select(fig.controls, 'Curve', SETUPS.map((s) => s.name), (i) => {
		S = SETUPS[i];
		reset();
	});
	select(fig.controls, 'Points', ['snap to rational points', 'move freely (real points)'], (i) => {
		snap = i === 0;
		if (snap) {
			P = find(P.x, P.y);
			Q = find(Q.x, Q.y);
		}
		draw();
	});
	// without a pointer: step P or Q through the rational points, left to right
	const stepper = (which: 'P' | 'Q'): void => {
		const sorted = [...rationals].sort((u, v) => u.x - v.x || u.y - v.y);
		const cur = which === 'P' ? P : Q;
		const i = sorted.findIndex((r) => r.x === cur.x && r.y === cur.y);
		const next = sorted[(i + 1) % sorted.length];
		if (which === 'P') P = next;
		else Q = next;
		draw();
	};
	button(fig.controls, 'Next P', () => stepper('P'));
	button(fig.controls, 'Next Q', () => stepper('Q'));
	reset();
	fig.controls.append(out, assoc);
}
