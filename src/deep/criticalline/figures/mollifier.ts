import { tex } from '../../../tex';
import { readout, slider } from '../../figure';
import { ink, panel, select, studyFigure } from '../../study';
import { buildP, c1, kappaFrom, pval, type Poly } from '../kappa';
import { meanSpacing } from '../math';
import { frameThrottle, heat, whenNear, work } from '../plot';

// Figure 6: what a mollifier does. log|V| and log|Vψ| on a stretch of the strip
// near height T, with ψ(s) = Σ_{n≤y} μ(n) n^{σ0−1/2} P(log(y/n)/log y) n^{−s},
// y = T^θ. The mean of |Vψ|² along σ0 = 1/2 − R/L is compared with Conrey's
// main term c(P, Q, R, θ).

const PRESETS: { label: string; P: Poly; b: number }[] = [
	{ label: 'P(x) = x, Q(x) = 1 − x (Levinson)', P: [0, 1], b: 1 },
	// optimum of Conrey's formula at θ = 4/7 with linear Q, found by this page's optimiser
	{ label: 'optimised P, Q(x) = 1 − 1.028x', P: buildP([-0.3423, 0.2016, -0.0225]), b: 1.028 },
	{ label: 'no mollifier (ψ = 1)', P: [], b: 1 },
];

export function mollifierFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 6',
		'A mollifier flattens V near the line',
		`Both panels show ${tex`\log|f(\sigma + it)|`} over about thirty mean spacings at height ${tex`T`}, with ${tex`(\sigma - \tfrac12)L`} across (${tex`L = \log T`}) and ${tex`t`} upwards; bright is large, dark is small, and the black pits are zeros. Left: ${tex`f = V = \zeta + (b/L)\zeta'`}. Right: ${tex`f = V\psi`} with the mollifier ${tex`\psi(s) = \sum_{n \le y}\mu(n)\,n^{\sigma_0 - 1/2}P\!\left(\tfrac{\log(y/n)}{\log y}\right)n^{-s}`}, ${tex`y = T^\theta`}, a truncation of ${tex`1/\zeta`}. The dashed line is ${tex`\sigma_0 = \tfrac12 - R/L`} (here ${tex`R = 1.3`}). The mollifier adds zeros of its own (all to the left, where it is large) and makes ${tex`|V\psi|`} close to 1 away from them. The readout gives the mean of ${tex`|V|^2`} and of ${tex`|V\psi|^2`} along ${tex`\sigma_0`} in the window, and Conrey's asymptotic constant ${tex`c(P, Q, R, \theta)`} for the same choices. At these heights ${tex`y`} is tiny (${tex`T^{4/7} \approx 50`} at ${tex`T = 1000`}) and the asymptotic regime is far away, so the agreement is rough; the computed means are given as they are.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const pl = panel(grid, '');
	pl.querySelector('h3')!.innerHTML = `${tex`\log|V|`}`;
	const pr = panel(grid, '');
	pr.querySelector('h3')!.innerHTML = `${tex`\log|V\psi|`}`;
	const CW = 360, CH = 380, NX = 120, NY = 190;
	const mk = (parent: HTMLElement) => {
		const c = document.createElement('canvas');
		c.width = CW;
		c.height = CH;
		c.className = 'cl-canvas';
		parent.appendChild(c);
		return c.getContext('2d')!;
	};
	const cl = mk(pl), cr = mk(pr);
	const out = readout(fig.controls);
	let T = 1000, theta = 4 / 7, preset = 0;
	const R = 1.3, X0 = -3, X1 = 6;
	let busy = false, again = false;

	const paint = (ctx: CanvasRenderingContext2D, data: Float32Array, L: number): void => {
		const img = ctx.createImageData(CW, CH);
		for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
			const k = Math.floor((j * NY) / CH) * NX + Math.floor((i * NX) / CW);
			const [r, g, b] = heat((data[k] + 3) / 6);
			const o = 4 * (j * CW + i);
			img.data[o] = r;
			img.data[o + 1] = g;
			img.data[o + 2] = b;
			img.data[o + 3] = 255;
		}
		ctx.putImageData(img, 0, 0);
		const xs = (x: number) => ((x - X0) / (X1 - X0)) * CW;
		ctx.strokeStyle = 'rgba(255,255,255,0.8)';
		ctx.beginPath();
		ctx.moveTo(xs(0), 0);
		ctx.lineTo(xs(0), CH);
		ctx.stroke();
		ctx.setLineDash([5, 4]);
		ctx.strokeStyle = ink.red;
		ctx.beginPath();
		ctx.moveTo(xs(-R), 0);
		ctx.lineTo(xs(-R), CH);
		ctx.stroke();
		ctx.setLineDash([]);
		ctx.fillStyle = '#fff';
		ctx.font = '11px ui-monospace, monospace';
		for (const x of [-2, 0, 2, 4]) ctx.fillText(String(x), xs(x) + 2, CH - 4);
		ctx.fillText('σ₀', xs(-R) - 18, 14);
		void L;
	};

	const run = async (): Promise<void> => {
		if (busy) {
			again = true;
			return;
		}
		busy = true;
		const L = Math.log(T);
		const W = 30 * meanSpacing(T);
		const p = PRESETS[preset];
		const P = p.P.length ? p.P : [1];
		const thetaUsed = p.P.length ? theta : 1e-9;
		out.textContent = 'computing…';
		const r = await work<{ lv: Float32Array; lm: Float32Array; meanV: number; meanM: number; meanLog: number; terms: number; y: number; ms: number }>({
			type: 'vgrid', s0: 0.5 + X0 / L, s1: 0.5 + X1 / L, t0: T, t1: T + W, nx: NX, ny: NY, b: p.b, L, theta: thetaUsed, R, P,
		});
		paint(cl, r.lv, L);
		paint(cr, r.lm, L);
		const Q = [1, -p.b];
		const c = p.P.length ? c1({ P: p.P, Q, R, theta }) : NaN;
		out.innerHTML = `T = ${T}, t up to ${(T + W).toFixed(1)}, L = ${L.toFixed(2)}, y = T^θ = ${r.y.toFixed(1)} (${r.terms} nonzero coefficients). Along σ₀: mean |V|² = ${r.meanV.toFixed(3)}, mean |Vψ|² = <b>${r.meanM.toFixed(3)}</b>, mean log|Vψ| = ${r.meanLog.toFixed(3)} ≤ ½ log(mean |Vψ|²) = ${(0.5 * Math.log(r.meanM)).toFixed(3)}. ${Number.isFinite(c) ? `Conrey’s main term c(P, Q, R, θ) = ${c.toFixed(3)}, giving κ ≥ ${kappaFrom(c, R).toFixed(4)} if this θ were admissible.` : ''} (${r.ms.toFixed(0)} ms in a worker.)`;
		busy = false;
		if (again) {
			again = false;
			void run();
		}
	};
	const later = frameThrottle(() => void run());
	slider(fig.controls, 'height T', { min: 200, max: 3000, step: 50, value: T, format: (v) => String(v) }, (v) => {
		T = v;
		later();
	});
	slider(fig.controls, 'θ (y = T^θ)', { min: 0.1, max: 1, step: 0.01, value: theta, format: (v) => v.toFixed(2) }, (v) => {
		theta = v;
		later();
	});
	select(fig.controls, 'P and Q', PRESETS.map((p) => p.label), (i) => {
		preset = i;
		later();
	});
	fig.controls.appendChild(out);
	out.textContent = 'waiting to scroll into view';
	void pval;
	whenNear(host, () => void run());
}
