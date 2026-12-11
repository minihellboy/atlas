import { el } from '../../../overview/thumbs/svg';
import { readout, slider, wideHost } from '../../figure';
import { select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { HALF_BASE, lineCover2, lineCover3, lines3, tubes2, type Config2, type Config3, type Tubes2 } from '../math';
import { C, CONFIG_COLOR, frame, label, num, onceNear, polyline, svgWithCanvas } from './common';

const W = 1100, H = 612, E2 = 8, EXTENT = 1.05;
const CONFIGS2: [Config2, string][] = [
	['perron', 'Perron trees'],
	['bush', 'bush'],
	['random', 'random positions'],
];
const CONFIGS3: [Config3, string][] = [
	['product', 'product of trees'],
	['bush', 'bush'],
	['hairbrush', 'hairbrush'],
	['random', 'random'],
];

// Figure 7: stickiness as a covering number of the set of lines, scale by scale
export function stickyFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 7',
		'Sticky and not sticky: how many ρ-tubes it takes to hold the δ-tubes',
		`A line is recorded by its direction and its position, and two lines are within ${tex`\rho`} when both differ by at most about ${tex`\rho`}. Left: the ${tex`256`} tubes of width ${tex`\delta = 1/256`} from Figure 2, grouped into boxes of side ${tex`\rho`} in (angle, offset); each group is drawn in its own colour with the ${tex`\rho`}-tube that holds it outlined. Directions alone already force at least ${tex`\rho^{-1}`} groups. When that is nearly all that is needed at every scale, each ${tex`\rho`}-tube holds about ${tex`\rho/\delta`} of the thin tubes and the arrangement is <b>sticky</b>; random positions need far more ${tex`\rho`}-tubes, each holding few. Right: the same count in ${tex`\R^3`} for the four arrangements of Figure 3 (${tex`\delta = 1/64`}, boxes of side ${tex`\rho`} in the four parameters of a line); a sticky set of lines grows like ${tex`\rho^{-2}`}, the minimum the directions allow, and the dotted line ${tex`\rho^{-4}`} is the most there can be.`,
	);
	const { svg, canvases } = svgWithCanvas(wideHost(fig.body, 760), W, H, [{ x: 20, y: 50, w: 480, h: 480, px: 560 }]);
	const [canvas] = canvases;
	const overlay = el('g', {}, svg);
	const out = readout(fig.controls);
	let config: Config2 = 'perron', rhoExp = 4;
	const tubes = new Map<Config2, Tubes2>();
	const T = (c: Config2): Tubes2 => {
		let t = tubes.get(c);
		if (!t) tubes.set(c, (t = tubes2(c, 2 ** -E2, 7)));
		return t;
	};
	let cover3: Map<Config3, number[]> | null = null;
	const RHO3 = [0, 1, 2, 3, 4, 5, 6];

	function drawLeft(): void {
		const t = T(config), rho = 2 ** -rhoExp;
		const groups = lineCover2(t, rho);
		const ctx = canvas.getContext('2d')!;
		const s = canvas.width / (2 * EXTENT);
		const X = (x: number): number => (x + EXTENT) * s, Y = (y: number): number => (EXTENT - y) * s;
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		let gi = 0;
		for (const members of groups.values()) {
			const hue = (gi++ * 137.5) % 360;
			// the ρ-tube: mean centre and direction of the members, length 1 + ρ, width ρ
			let cx = 0, cy = 0, ux = 0, uy = 0;
			for (const i of members) {
				cx += t.cx[i];
				cy += t.cy[i];
				const sg = t.ux[i] * t.ux[members[0]] + t.uy[i] * t.uy[members[0]] < 0 ? -1 : 1;
				ux += sg * t.ux[i];
				uy += sg * t.uy[i];
			}
			cx /= members.length;
			cy /= members.length;
			const nrm = Math.hypot(ux, uy);
			ux /= nrm;
			uy /= nrm;
			const hl = 0.5 + rho / 2, hw = Math.max(rho, t.delta) / 2;
			ctx.beginPath();
			ctx.moveTo(X(cx - hl * ux - hw * -uy), Y(cy - hl * uy - hw * ux));
			ctx.lineTo(X(cx + hl * ux - hw * -uy), Y(cy + hl * uy - hw * ux));
			ctx.lineTo(X(cx + hl * ux + hw * -uy), Y(cy + hl * uy + hw * ux));
			ctx.lineTo(X(cx - hl * ux + hw * -uy), Y(cy - hl * uy + hw * ux));
			ctx.closePath();
			ctx.fillStyle = `hsla(${hue} 60% 55% / 0.10)`;
			ctx.fill();
			ctx.strokeStyle = `hsla(${hue} 60% 60% / 0.6)`;
			ctx.lineWidth = 1;
			ctx.stroke();
			ctx.strokeStyle = `hsla(${hue} 75% 65% / 0.9)`;
			ctx.lineWidth = Math.max(1, t.delta * s);
			for (const i of members) {
				ctx.beginPath();
				ctx.moveTo(X(t.cx[i] - 0.5 * t.ux[i]), Y(t.cy[i] - 0.5 * t.uy[i]));
				ctx.lineTo(X(t.cx[i] + 0.5 * t.ux[i]), Y(t.cy[i] + 0.5 * t.uy[i]));
				ctx.stroke();
			}
		}
		const n = t.n, N = groups.size;
		out.textContent = `${CONFIGS2.find((c) => c[0] === config)![1]}, δ = 1/256, ρ = 1/${2 ** rhoExp}: ${N} ρ-tubes hold the ${n} δ-tubes (the angles span π, so directions alone need about π/ρ ≈ ${Math.round(Math.PI * 2 ** rhoExp)}, or all ${n} once π/ρ exceeds ${n}; ${n} ρ-tubes would mean no grouping at all) · on average ${num(n / N, 1)} δ-tubes per ρ-tube, against about ${num(Math.max(1, n / (Math.PI * 2 ** rhoExp)), 1)} for a perfectly sticky arrangement`;
	}

	function drawRight(): void {
		overlay.replaceChildren();
		label(overlay, 20, 32, 'in the plane: δ-tubes grouped into ρ-tubes', 14, C.text);
		el('rect', { x: 20, y: 50, width: 480, height: 480, fill: 'none', stroke: C.axis }, overlay);
		if (!cover3) return;
		const n = lines3('bush', 1 / 64, 2).n;
		const f = frame(overlay, { x: 620, y: 50, w: 440, h: 420 }, [0, 6], [0, Math.log2(n) + 0.5], {
			x: RHO3.map((e) => [e, e ? `1/${2 ** e}` : '1'] as [number, string]),
			y: [0, 4, 8, 12].map((v) => [v, `${2 ** v}`] as [number, string]),
			xLabel: 'ρ',
			yLabel: 'ρ-boxes needed to hold the lines (ℝ³, δ = 1/64, logarithmic)',
		});
		const b = cover3.get('bush')!;
		polyline(overlay, RHO3.map((e) => [f.x(e), f.y(Math.min(Math.log2(n), Math.log2(b[0]) + 2 * e))]), C.dim, { 'stroke-dasharray': '6 5', 'stroke-width': 1.3 });
		polyline(overlay, RHO3.map((e) => [f.x(e), f.y(Math.min(Math.log2(n), Math.log2(b[0]) + 4 * e))]), C.dim, { 'stroke-dasharray': '2 4', 'stroke-width': 1.3 });
		polyline(overlay, [[f.x(0), f.y(Math.log2(n))], [f.x(6), f.y(Math.log2(n))]], C.axis);
		label(overlay, f.x(0) + 6, f.y(Math.log2(n)) + 15, `all ${n} lines`, 11, C.dim);
		for (const [c] of CONFIGS3) {
			const v = cover3.get(c)!;
			polyline(overlay, RHO3.map((e, i) => [f.x(e), f.y(Math.log2(v[i]))]), CONFIG_COLOR[c]);
		}
		CONFIGS3.forEach(([c, name], i) => {
			const v = cover3!.get(c)!;
			el('rect', { x: 620, y: 518 + i * 17, width: 12, height: 3, fill: CONFIG_COLOR[c] }, overlay);
			label(overlay, 638, 524 + i * 17, `${name}: ${v[3]} boxes at ρ = 1/8`, 11, CONFIG_COLOR[c]);
		});
		label(overlay, 620, 600, `dashed: ρ⁻² (sticky) · dotted: ρ⁻⁴ · directions alone: ≈ ${Math.round((2 * HALF_BASE * 8) ** 2)} at 1/8`, 11, C.dim);
	}

	select(fig.controls, 'arrangement (left)', CONFIGS2.map((c) => c[1]), (i) => {
		config = CONFIGS2[i][0];
		drawLeft();
	});
	slider(fig.controls, 'ρ', { min: 1, max: E2, step: 1, value: rhoExp, format: (v) => `1/${2 ** v}` }, (v) => {
		rhoExp = v;
		drawLeft();
	});
	onceNear(fig.root, () => {
		drawLeft();
		drawRight();
		setTimeout(() => {
			cover3 = new Map(CONFIGS3.map(([c]) => {
				const L = lines3(c, 1 / 64, 2);
				return [c, RHO3.map((e) => lineCover3(L, 2 ** -e))];
			}));
			drawRight();
		}, 0);
	});
}
