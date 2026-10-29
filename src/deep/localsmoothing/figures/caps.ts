import { el } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { tex } from '../../../tex';
import { capExtension, rng } from '../math';
import { C, label, serif, stage } from './common';

// Figure 4: Lemma 9.4 in the plane. Disjoint caps C_j of angular radius cδ on
// the circle, each modulated so that its extension E h_j(δ⁻² Y) has modulus
// about σ(C_j) on the unit tube T_2δ(ω_j, x_j). With independent random signs
// the expected value of |Σ ε_j E h_j|² is Σ |E h_j|²: interference averages out
// and only the tubes remain. Everything is computed on a grid in Y.

const W = 1100, H = 418;
const S = 338, Y0 = 44, XS = [16, 381, 746];
const G = 300; // grid points per side
const CAP = 0.5; // c: cap half-angle is cδ

export function capsFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 4',
		'Random signs on caps: the square of a sum becomes a sum of tubes',
		`Each of the ${tex`J`} caps has angular radius ${tex`c\delta`} (${tex`c = 1/2`}) about a direction ${tex`\omega_j`} from a ${tex`\delta`}-separated set, and carries the phase ${tex`e^{-i\delta^{-2}x_j\cdot\omega}`}. Left: ${tex`|\sum_j \eps_j Eh_j(\delta^{-2}Y)|^2`} for one choice of signs. Middle: its running mean over independent draws. Right: ${tex`\sum_j |Eh_j(\delta^{-2}Y)|^2`}, the exact expectation, with the tubes ${tex`T_{2\delta}(\omega_j, x_j)`} of the lemma outlined: length 1, radius ${tex`2\delta`}. All three are divided by ${tex`\sigma(C_j)^2`} and share one colour scale. Each bright stripe is wider and much longer than its tube (main lobe of radius about ${tex`2\pi\delta`}); the lemma only uses the lower bound ${tex`|Eh_j| \gtrsim \sigma(C_j)`} on the tube.`,
	);
	const { svg, canvas } = stage(fig.body, W, H);
	const ctxs = XS.map((x) => canvas(x, Y0, S, S, G).getContext('2d')!);
	const titles = ['one draw of signs', 'mean over draws', 'Σ |E h_j|²: the tubes'];
	XS.forEach((x, i) => {
		el('rect', { x: x - 0.5, y: Y0 - 0.5, width: S + 1, height: S + 1, fill: 'none', stroke: C.axis }, svg);
		label(svg, x, Y0 - 12, titles[i], 13, C.text, serif);
	});
	const drawsLab = label(svg, XS[1] + 8, Y0 + S - 10, '', 11, C.text);
	const tubeG = el('g', {}, svg);
	label(svg, XS[0], Y0 + S + 20, 'window: −1 ≤ Y₁, Y₂ ≤ 1 (X = δ⁻² Y)', 10, C.dim);

	let delta = 0.08, J = 3, seed = 3, playing = true;
	let ext: Float64Array[] = []; // E h_j on the grid, complex interleaved, divided by σ(C_j)
	let expect = new Float64Array(G * G), mean = new Float64Array(G * G), one = new Float64Array(G * G);
	let draws = 0, vmax = 1;
	let tubes: { th: number; x: [number, number] }[] = [];
	const imgs = ctxs.map((c) => c.createImageData(G, G));
	const signs = rng(99);

	const setup = (): void => {
		const R = rng(seed);
		const K = Math.floor((2 * Math.PI) / delta); // a maximal δ-separated set of directions
		const pool = Array.from({ length: K }, (_, k) => (2 * Math.PI * k) / K);
		tubes = [];
		for (let j = 0; j < Math.min(J, K); j++) {
			const k = Math.floor(R() * pool.length);
			tubes.push({ th: pool.splice(k, 1)[0], x: [(R() - 0.5) * 1.1, (R() - 0.5) * 1.1] });
		}
		const xs = new Float64Array(G * G), ys = new Float64Array(G * G);
		for (let b = 0; b < G; b++)
			for (let a = 0; a < G; a++) {
				xs[b * G + a] = (-1 + ((a + 0.5) / G) * 2) / delta ** 2;
				ys[b * G + a] = (1 - ((b + 0.5) / G) * 2) / delta ** 2;
			}
		const half = CAP * delta, sig = 2 * half;
		ext = tubes.map((t) => {
			const e = capExtension(t.th, half, [t.x[0] / delta ** 2, t.x[1] / delta ** 2], xs, ys, 32);
			for (let i = 0; i < e.length; i++) e[i] /= sig;
			return e;
		});
		expect = new Float64Array(G * G);
		for (const e of ext) for (let i = 0; i < G * G; i++) expect[i] += e[2 * i] ** 2 + e[2 * i + 1] ** 2;
		vmax = 0;
		for (let i = 0; i < G * G; i++) vmax = Math.max(vmax, expect[i]);
		mean = new Float64Array(G * G);
		one = new Float64Array(G * G);
		draws = 0;
		paint(2, expect);
		drawTubes();
		step();
	};

	const drawTubes = (): void => {
		tubeG.replaceChildren();
		const sx = (y: number): number => XS[2] + ((y + 1) / 2) * S, sy = (y: number): number => Y0 + ((1 - y) / 2) * S;
		for (const t of tubes) {
			// the open 2δ-neighbourhood of the unit segment: a stadium
			const u = [Math.cos(t.th), Math.sin(t.th)], v = [-u[1], u[0]], w = 2 * delta;
			const P = (a: number, b: number): string => `${sx(t.x[0] + a * u[0] + b * v[0]).toFixed(1)} ${sy(t.x[1] + a * u[1] + b * v[1]).toFixed(1)}`;
			const rad = ((w / 2) * S).toFixed(1);
			const d = `M${P(-0.5, -w)}L${P(0.5, -w)}A${rad} ${rad} 0 0 0 ${P(0.5, w)}L${P(-0.5, w)}A${rad} ${rad} 0 0 0 ${P(-0.5, -w)}Z`;
			el('path', { d, fill: 'none', stroke: C.green, 'stroke-width': 1.2, 'stroke-opacity': 0.9 }, tubeG);
		}
	};

	// Colour map: dark → blue → amber → white, on v/vmax
	const paint = (k: number, vals: Float64Array): void => {
		const d = imgs[k].data;
		for (let i = 0; i < G * G; i++) {
			const v = Math.min(1, vals[i] / vmax);
			const r = v < 0.5 ? 13 + (111 - 13) * 2 * v : 111 + (250 - 111) * (2 * v - 1);
			const g = v < 0.5 ? 13 + (150 - 13) * 2 * v : 150 + (215 - 150) * (2 * v - 1);
			const b = v < 0.5 ? 18 + (230 - 18) * 2 * v : 230 + (120 - 230) * (2 * v - 1);
			d[4 * i] = r;
			d[4 * i + 1] = g;
			d[4 * i + 2] = b;
			d[4 * i + 3] = 255;
		}
		ctxs[k].putImageData(imgs[k], 0, 0);
	};

	const step = (): void => {
		const eps = ext.map(() => (signs() < 0.5 ? -1 : 1));
		for (let i = 0; i < G * G; i++) {
			let x = 0, y = 0;
			for (let j = 0; j < ext.length; j++) {
				x += eps[j] * ext[j][2 * i];
				y += eps[j] * ext[j][2 * i + 1];
			}
			one[i] = x * x + y * y;
			mean[i] = (mean[i] * draws + one[i]) / (draws + 1);
		}
		draws++;
		paint(0, one);
		paint(1, mean);
		// relative L¹ distance of the running mean from the expectation
		let num = 0, den = 0;
		for (let i = 0; i < G * G; i++) {
			num += Math.abs(mean[i] - expect[i]);
			den += expect[i];
		}
		drawsLab.textContent = `${draws} draw${draws === 1 ? '' : 's'}`;
		out.textContent = `J = ${tubes.length} caps, δ = ${delta.toFixed(2)} · mean vs expectation: relative L¹ error ${(num / den).toFixed(3)} (≈ 1/√draws)`;
	};

	button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Play';
	});
	button(fig.controls, 'New caps', () => {
		seed++;
		setup();
	});
	slider(fig.controls, 'δ', { min: 0.07, max: 0.2, step: 0.01, value: delta, format: (v) => v.toFixed(2) }, (v) => {
		delta = v;
		setup();
	});
	slider(fig.controls, 'caps J', { min: 1, max: 10, step: 1, value: J }, (v) => {
		J = v;
		setup();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);

	let started = false, acc = 0;
	whenVisible(fig.root, (_, dt) => {
		if (!started) {
			started = true;
			setup();
		}
		if (!playing) return;
		acc += dt;
		if (acc > 1 / 12) {
			acc = 0;
			step();
		}
	});
}
