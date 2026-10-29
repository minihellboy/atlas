import { el, pathD } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { tex } from '../../../tex';
import { rng } from '../math';
import { C, label, serif, stage } from './common';

// Figure 5: the imaginary light ray. A superposition of plane waves
// e^{i(X·ξ − T|ξ|)} with |ξ| ≈ N and random directions and phases, evaluated
// at real points (left) and at the complex points (T − iℓ, X − iℓω) (middle).
// The continuation multiplies each mode by exp(ℓ(ξ·ω − |ξ|)) =
// exp(−ℓ|ξ||ω − ξ/|ξ||²/2): a Gaussian filter in direction of width (Nℓ)^{−1/2}.

const W = 1100, H = 404;
const S = 340, Y0 = 42, XA = 16, XB = 374;
const PX = 128;
const N = 60; // central frequency; the window is [−1, 1]²
const J = 180; // modes
const PC = { x: 905, y: 222, r: 112 };

export function lightRayFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 5',
		'Filtering a wave by direction with an imaginary translation',
		`${J} plane waves with ${tex`|\xi|`} between ${tex`0.85N`} and ${tex`1.15N`} (${tex`N = ${N}`}), random directions and phases. Left: ${tex`\operatorname{Re} u(T, X)`}. Middle: the same sum evaluated at ${tex`(T - i\ell, X - i\ell\omega)`}, each mode continued analytically, which multiplies it by ${tex`e^{\ell(\xi\cdot\omega - |\xi|)} = e^{-\ell|\xi|\,|\omega - \hat\xi|^2/2}`}. Right: the weights on the circle of directions (dots, one per mode) and the Gaussian ${tex`e^{-N\ell(1-\cos\theta)}`}. Each panel is scaled to its own root mean square; the readout gives the energy that survives.`,
	);
	const { svg, canvas } = stage(fig.body, W, H);
	const cA = canvas(XA, Y0, S, S, PX).getContext('2d')!, cB = canvas(XB, Y0, S, S, PX).getContext('2d')!;
	const iA = cA.createImageData(PX, PX), iB = cB.createImageData(PX, PX);
	for (const [x, t] of [[XA, 'Re u(T, X): all directions'], [XB, 'Re u(T − iℓ, X − iℓω)']] as const) {
		el('rect', { x: x - 0.5, y: Y0 - 0.5, width: S + 1, height: S + 1, fill: 'none', stroke: C.axis }, svg);
		label(svg, x, Y0 - 12, t, 13, C.text, serif);
	}
	const arrowB = el('line', { stroke: C.accent, 'stroke-width': 2.5, 'marker-end': 'url(#lsm-ray-arrow)' }, svg);
	const defs = el('defs', {}, svg);
	const mk = el('marker', { id: 'lsm-ray-arrow', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, defs);
	el('path', { d: 'M0 0L10 5L0 10z', fill: C.accent }, mk);
	const omegaLab = label(svg, 0, 0, 'ω', 14, C.accent, serif);

	// Polar panel
	label(svg, PC.x - 150, Y0 - 12, 'weights on the circle of directions', 13, C.text, serif);
	el('circle', { cx: PC.x, cy: PC.y, r: PC.r, fill: 'none', stroke: C.axis }, svg);
	el('circle', { cx: PC.x, cy: PC.y, r: PC.r * 0.45, fill: 'none', stroke: C.grid }, svg);
	const gauss = el('path', { fill: 'rgba(242,193,78,0.10)', stroke: C.accent, 'stroke-width': 1.5 }, svg);
	const dotsG = el('g', {}, svg);
	const omegaP = el('line', { x1: PC.x, y1: PC.y, stroke: C.accent, 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }, svg);
	const widthLab = label(svg, PC.x - 150, PC.y + PC.r + 40, '', 11, C.text);

	// Modes: frequency vectors and random phases
	const R = rng(7);
	const kx = new Float64Array(J), ky = new Float64Array(J), kk = new Float64Array(J), th = new Float64Array(J), ph = new Float64Array(J);
	for (let j = 0; j < J; j++) {
		th[j] = 2 * Math.PI * R();
		kk[j] = N * (0.85 + 0.3 * R());
		kx[j] = kk[j] * Math.cos(th[j]);
		ky[j] = kk[j] * Math.sin(th[j]);
		ph[j] = 2 * Math.PI * R();
	}
	// e^{i ξ_x x} and e^{i ξ_y y} on the grid, so each pixel costs one complex product per mode
	const xs = Array.from({ length: PX }, (_, a) => -1 + ((a + 0.5) / PX) * 2);
	const exr = new Float64Array(J * PX), exi = new Float64Array(J * PX), eyr = new Float64Array(J * PX), eyi = new Float64Array(J * PX);
	for (let j = 0; j < J; j++)
		for (let a = 0; a < PX; a++) {
			exr[j * PX + a] = Math.cos(kx[j] * xs[a]);
			exi[j * PX + a] = Math.sin(kx[j] * xs[a]);
			eyr[j * PX + a] = Math.cos(-ky[j] * xs[a]); // rows run downwards: y = −x
			eyi[j * PX + a] = Math.sin(-ky[j] * xs[a]);
		}

	let ell = 0.35, omega = 0.6, T = 0, playing = true;
	const w = new Float64Array(J);
	const fa = new Float64Array(PX * PX), fb = new Float64Array(PX * PX);

	const weights = (): void => {
		const ox = Math.cos(omega), oy = Math.sin(omega);
		// exp(ℓ(ξ·ω − |ξ|)), exactly the factor from the complex translation
		for (let j = 0; j < J; j++) w[j] = Math.exp(ell * (kx[j] * ox + ky[j] * oy - kk[j]));
		// polar picture
		const pts: number[] = [];
		for (let k = 0; k <= 360; k++) {
			const a = (2 * Math.PI * k) / 360;
			const g = Math.exp(-N * ell * (1 - Math.cos(a - omega)));
			const r = PC.r * (0.45 + 0.55 * g);
			pts.push(PC.x + r * Math.cos(a), PC.y - r * Math.sin(a));
		}
		gauss.setAttribute('d', pathD(pts, true));
		dotsG.replaceChildren();
		for (let j = 0; j < J; j++) {
			const r = PC.r * (0.45 + 0.55 * w[j]);
			el('circle', { cx: PC.x + r * Math.cos(th[j]), cy: PC.y - r * Math.sin(th[j]), r: 2.2, fill: w[j] > 0.5 ? C.accent : C.blue, 'fill-opacity': 0.4 + 0.6 * w[j] }, dotsG);
		}
		omegaP.setAttribute('x2', String(PC.x + PC.r * 1.12 * Math.cos(omega)));
		omegaP.setAttribute('y2', String(PC.y - PC.r * 1.12 * Math.sin(omega)));
		const cx = XB + S / 2, cy = Y0 + S / 2;
		arrowB.setAttribute('x1', String(cx));
		arrowB.setAttribute('y1', String(cy));
		arrowB.setAttribute('x2', String(cx + 60 * Math.cos(omega)));
		arrowB.setAttribute('y2', String(cy - 60 * Math.sin(omega)));
		omegaLab.setAttribute('x', String(cx + 76 * Math.cos(omega) - 5));
		omegaLab.setAttribute('y', String(cy - 76 * Math.sin(omega) + 5));
		// Measured angular spread of the weights against (Nℓ)^{−1/2}
		let sw = 0, s2 = 0, e2 = 0;
		for (let j = 0; j < J; j++) {
			const d = Math.atan2(Math.sin(th[j] - omega), Math.cos(th[j] - omega));
			sw += w[j];
			s2 += w[j] * d * d;
			e2 += w[j] * w[j];
		}
		const pred = ell > 0 ? 1 / Math.sqrt(N * ell) : Infinity;
		const meas = Math.sqrt(s2 / sw);
		const deg = (r: number): string => (Number.isFinite(r) ? `${((r * 180) / Math.PI).toFixed(1)}°` : '∞');
		widthLab.textContent = `width (Nℓ)^(−1/2) = ${deg(pred)} · weighted rms angle ${deg(meas)}`;
		out.textContent = `Nℓ = ${(N * ell).toFixed(1)} · energy kept Σw²/J = ${(e2 / J).toFixed(3)} · modes with w > ½: ${Array.from(w).filter((x) => x > 0.5).length} of ${J}`;
	};

	const field = (): void => {
		// coefficients at time T: c_j e^{−i|ξ_j|T}, and the filtered ones c_j w_j e^{−i|ξ_j|T}
		const cr = new Float64Array(J), ci = new Float64Array(J);
		for (let j = 0; j < J; j++) {
			cr[j] = Math.cos(ph[j] - kk[j] * T);
			ci[j] = Math.sin(ph[j] - kk[j] * T);
		}
		const tr = new Float64Array(J), ti = new Float64Array(J);
		for (let b = 0; b < PX; b++) {
			for (let j = 0; j < J; j++) {
				const yr = eyr[j * PX + b], yi = eyi[j * PX + b];
				tr[j] = cr[j] * yr - ci[j] * yi;
				ti[j] = cr[j] * yi + ci[j] * yr;
			}
			for (let a = 0; a < PX; a++) {
				let sa = 0, sb = 0;
				for (let j = 0; j < J; j++) {
					const re = tr[j] * exr[j * PX + a] - ti[j] * exi[j * PX + a];
					sa += re;
					sb += w[j] * re;
				}
				fa[b * PX + a] = sa;
				fb[b * PX + a] = sb;
			}
		}
		paint(cA, iA, fa);
		paint(cB, iB, fb);
	};

	const paint = (ctx: CanvasRenderingContext2D, img: ImageData, f: Float64Array): void => {
		let ms = 0;
		for (let i = 0; i < f.length; i++) ms += f[i] * f[i];
		const sc = 1 / (2.2 * Math.sqrt(ms / f.length) || 1);
		const d = img.data;
		for (let i = 0; i < f.length; i++) {
			const v = Math.max(-1, Math.min(1, f[i] * sc));
			const a = Math.abs(v);
			const [r, g, b] = v > 0 ? [242, 193, 78] : [111, 179, 242];
			d[4 * i] = 13 + (r - 13) * a;
			d[4 * i + 1] = 13 + (g - 13) * a;
			d[4 * i + 2] = 18 + (b - 18) * a;
			d[4 * i + 3] = 255;
		}
		ctx.putImageData(img, 0, 0);
	};

	button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Play';
	});
	slider(fig.controls, 'ℓ', { min: 0, max: 1, step: 0.01, value: ell, format: (v) => v.toFixed(2) }, (v) => {
		ell = v;
		weights();
		field();
	});
	slider(fig.controls, 'direction ω', { min: 0, max: 360, step: 1, value: Math.round((omega * 180) / Math.PI), format: (v) => `${v}°` }, (v) => {
		omega = (v * Math.PI) / 180;
		weights();
		field();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	weights();
	field();
	whenVisible(fig.root, (_, dt) => {
		if (!playing) return;
		T += dt * 0.12;
		field();
	});
}
