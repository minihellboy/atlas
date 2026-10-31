import { button, readout, spacer } from '../../figure';
import { ink, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { coxeterPlane } from '../../../timeline/illustrations/e8';
import { coxeterMatrix, e8dot, embedR8, gqnum, gval, icosianE8, icosianUnits, innerProductProfile, order, type GQ } from '../math';

const W = 1100, H = 560;

type V4 = [number, number, number, number];

// The invariant plane on which x ↦ l x r rotates by 12° = 2π/30: with l of
// order 5 (real part cos 72°) and r of order 6 (real part cos 60°) the two
// rotation angles are 72° ± 60°, so this is a Coxeter element of H4
function h4Plane(): [V4, V4] {
	const U = icosianUnits();
	const l = U.find((u) => order(u) === 5 && gval(u[0]) > 0)!;
	const r = U.find((u) => order(u) === 6 && gval(u[1]) === 0)!;
	const apply = (v: number[]): number[] => {
		const lq = gqnum(l), rq = gqnum(r);
		const m = (a: number[], b: number[]): number[] => [
			a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
			a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
			a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
			a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
		];
		return m(m(lq, v), rq);
	};
	let v = [0.9, 0.3, -0.2, 0.5];
	const u = [0, 0, 0, 0], w = [0, 0, 0, 0];
	for (let k = 0; k < 30; k++) {
		const a = (2 * Math.PI * k) / 30;
		for (let i = 0; i < 4; i++) {
			u[i] += Math.cos(a) * v[i];
			w[i] += Math.sin(a) * v[i];
		}
		v = apply(v);
	}
	const dot = (a: number[], b: number[]): number => a.reduce((s, x, i) => s + x * b[i], 0);
	const nu = Math.sqrt(dot(u, u));
	const e1 = u.map((x) => x / nu);
	const p = dot(w, e1);
	const w2 = w.map((x, i) => x - p * e1[i]);
	const nw = Math.sqrt(dot(w2, w2));
	return [e1 as V4, w2.map((x) => x / nw) as V4];
}

// Figure 4: the 240 roots of E8 built from icosians, drawn in the Coxeter
// plane of E8 or, using only their quaternion part, in the Coxeter plane of H4
export function rootsFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 4',
		'Two hundred and forty icosians make E₈',
		`The 120 unit icosians (gold) and the 120 icosians ${tex`\varphi^{-1}u`} (blue), with the inner product ${tex`\langle x, y\rangle = \operatorname{Re}(x\bar y)`} in which ${tex`\varphi`} is then replaced by 1. Every one of the 240 has norm 1, and each sees the others at inner products 1, ½, 0, −½, −1 exactly 1, 56, 126, 56 and 1 times: the root system of ${tex`E_8`}, computed here in exact arithmetic. <b>E₈ view</b>: the roots mapped isometrically to ${tex`\mathbb{R}^8`} and projected to the plane where a Coxeter element (the product of the 8 simple reflections, order 30) acts as a rotation by 12°: eight rings of 30. <b>H₄ view</b>: only the quaternion itself, projected to the Coxeter plane of the 600-cell. The gold and blue sets become two concentric 600-cells, radii in the ratio ${tex`\varphi`}. Hover a root to see its 56 nearest neighbours.`,
	);
	const canvas = document.createElement('canvas');
	canvas.style.width = '100%';
	canvas.style.display = 'block';
	fig.body.appendChild(canvas);
	const ctx = canvas.getContext('2d')!;
	const dpr = Math.min(2, devicePixelRatio);
	canvas.width = W * dpr;
	canvas.height = H * dpr;
	ctx.scale(dpr, dpr);

	const { roots, kind } = icosianE8();
	const N = roots.length;
	const v8 = roots.map(embedR8);
	const { c } = coxeterMatrix(v8);
	const [u8, w8] = coxeterPlane(c, 1);
	const [u4, w4] = h4Plane();
	const dot = (a: number[], b: number[]): number => a.reduce((s, x, i) => s + x * b[i], 0);
	const E8P = v8.map((x) => [dot(x, u8), dot(x, w8)]);
	const H4P = roots.map((q: GQ) => {
		const x = gqnum(q);
		return [dot(x, u4), dot(x, w4)];
	});
	const nbrs = roots.map((a) => roots.flatMap((b, j) => (e8dot(a, b) === 0.5 ? [j] : [])));
	const profile = innerProductProfile(roots);

	let view = 0, hover = -1, showEdges = true, t = 1; // t animates between views
	const target = (): number => (view === 0 ? 1 : 0);

	const P = (i: number): [number, number] => {
		const s = 250;
		const a = E8P[i], b = H4P[i];
		const sa = 1 / 0.82, sb = 1;
		return [W / 2 + s * (t * a[0] * sa + (1 - t) * b[0] * sb), H / 2 - s * (t * a[1] * sa + (1 - t) * b[1] * sb)];
	};

	function draw(): void {
		ctx.fillStyle = '#111117';
		ctx.fillRect(0, 0, W, H);
		const pts = roots.map((_, i) => P(i));
		if (showEdges) {
			ctx.strokeStyle = 'rgba(140,150,190,0.07)';
			ctx.lineWidth = 1;
			ctx.beginPath();
			for (let i = 0; i < N; i++) for (const j of nbrs[i]) if (j > i) (ctx.moveTo(...pts[i]), ctx.lineTo(...pts[j]));
			ctx.stroke();
		}
		if (hover >= 0) {
			ctx.strokeStyle = 'rgba(95,211,166,0.6)';
			ctx.beginPath();
			for (const j of nbrs[hover]) (ctx.moveTo(...pts[hover]), ctx.lineTo(...pts[j]));
			ctx.stroke();
		}
		for (let i = 0; i < N; i++) {
			const on = hover >= 0 && (i === hover || nbrs[hover].includes(i));
			ctx.fillStyle = i === hover ? '#ffffff' : on ? ink.green : kind[i] ? ink.blue : ink.gold;
			ctx.beginPath();
			ctx.arc(pts[i][0], pts[i][1], on ? 4.2 : 3.2, 0, 2 * Math.PI);
			ctx.fill();
		}
		ctx.fillStyle = ink.muted;
		ctx.font = '13px ui-monospace, monospace';
		ctx.fillText(t > 0.99 ? 'E₈ Coxeter plane (h = 30)' : t < 0.01 ? 'H₄ Coxeter plane: two 600-cells' : '', 20, 26);
		ctx.fillStyle = ink.gold;
		ctx.fillText('● unit icosians u', 20, H - 40);
		ctx.fillStyle = ink.blue;
		ctx.fillText('● φ⁻¹ u', 20, H - 20);
	}

	canvas.addEventListener('mousemove', (e) => {
		const rect = canvas.getBoundingClientRect();
		const x = ((e.clientX - rect.left) / rect.width) * W, y = ((e.clientY - rect.top) / rect.height) * H;
		let best = -1, bd = 64;
		for (let i = 0; i < N; i++) {
			const [px, py] = P(i);
			const d = (px - x) ** 2 + (py - y) ** 2;
			if (d < bd) (bd = d, best = i);
		}
		if (best !== hover) {
			hover = best;
			if (hover >= 0) {
				const q = roots[hover];
				const s = q.map((g) => gval(g).toFixed(3)).join(', ');
				hoverOut.textContent = `root ${hover + 1}: ${kind[hover] ? 'φ⁻¹ × ' : ''}(${kind[hover] ? roots[hover - 120].map((g) => gval(g).toFixed(3)).join(', ') : s}), ${nbrs[hover].length} neighbours at ⟨x, y⟩ = ½`;
			}
			draw();
		}
	});
	canvas.addEventListener('mouseleave', () => ((hover = -1), draw()));

	select(fig.controls, 'View', ['E₈ Coxeter plane', 'H₄: quaternion part only'], (i) => {
		view = i;
		animate();
	});
	const eb = button(fig.controls, 'Edges', () => {
		showEdges = !showEdges;
		eb.classList.toggle('on', showEdges);
		draw();
	});
	eb.classList.add('on');
	spacer(fig.controls);
	const out = readout(fig.controls);
	const hoverOut = readout(fig.controls);
	out.textContent = `exact check: ${N} roots, all of norm 1: ${profile.norms ? '✓' : '✗'} · inner products per root: ${profile.values.map((v, k) => `${profile.counts[k]} at ${v === 0.5 ? '½' : v === -0.5 ? '−½' : v}`).join(', ')}${profile.uniform ? ' ✓ (the same for every root)' : ' ✗'}`;

	function animate(): void {
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const goal = target();
		if (reduced) {
			t = goal;
			draw();
			return;
		}
		const step = (): void => {
			t += Math.sign(goal - t) * 0.04;
			if (Math.abs(goal - t) < 0.04) t = goal;
			draw();
			if (t !== goal) requestAnimationFrame(step);
		};
		requestAnimationFrame(step);
	}
	draw();
}
