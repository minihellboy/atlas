import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { readout, slider } from '../../figure';
import { ink, studyFigure } from '../../study';
import { meanSpacing } from '../math';
import { axes, frameThrottle, svgIn, vline, whenNear, work } from '../plot';

// Figure 7: Littlewood's lemma checked on a box. ν(σ) = number of zeros of Vψ with
// real part > σ, counted by the argument principle on [σ, 3] × [T, T + W]; its
// integral against the four boundary integrals of log Vψ.
export function littlewoodFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 7',
		'Littlewood’s lemma: zeros to the right of σ₀ cost log |Vψ|',
		`For ${tex`f = V\psi`} (Levinson's ${tex`P(x) = x`}, ${tex`Q(x) = 1 - x`}) on the box ${tex`\sigma_0 \le \sigma \le 3`}, ${tex`T \le t \le T + W`} with ${tex`W`} twelve mean spacings (the window of Figure 5 at the same height): the step function, drawn for ${tex`(\sigma - \tfrac12)L \le 4`} (it is 0 beyond), is ${tex`\nu(\sigma)`}, the number of zeros of ${tex`f`} in the box with real part greater than ${tex`\sigma`}, each value obtained from a winding number. Its integral is ${tex`\sum (\beta - \sigma_0)`} over those zeros. Littlewood's lemma says ${tex`2\pi\int_{\sigma_0}^{3}\nu(\sigma)\,d\sigma`} equals ${tex`\int \log|f(\sigma_0 + it)|\,dt - \int\log|f(3 + it)|\,dt + \int \arg f(\sigma + i(T{+}W))\,d\sigma - \int \arg f(\sigma + iT)\,d\sigma`}; the readout computes both sides. In Levinson's argument the last three terms are negligible as ${tex`T \to \infty`}, the first is bounded by the mean square through ${tex`\int\log|f| \le \tfrac W2 \log\big(\tfrac1W\int|f|^2\big)`}, and every zero of ${tex`V`} with ${tex`\beta \ge \tfrac12`} contributes at least ${tex`R/L`} to the left side.`,
	);
	const narrow = host.clientWidth < 640;
	const W = narrow ? 420 : 920, H = 280;
	const svg = svgIn(fig.body, W, H, 'Zero count to the right of sigma for V psi');
	const out = readout(fig.controls);
	let T = 400, theta = 0.5, R = 1.3;
	let busy = false, again = false;

	const run = async (): Promise<void> => {
		if (busy) {
			again = true;
			return;
		}
		busy = true;
		const L = Math.log(T);
		const s0 = 0.5 - R / L;
		const Wt = 12 * meanSpacing(T);
		out.textContent = 'computing…';
		const r = await work<{ rhs: { left: number; right: number; top: number; bottom: number; total: number }; nu: [number, number][]; jumps: [number, number][]; sumBeta: number; ms: number }>({
			type: 'littlewood', box: { s0, s1: 3, t0: T, t1: T + Wt }, b: 1, L, theta, R, P: [0, 1], nSigma: 40,
		});
		svg.replaceChildren();
		const maxNu = Math.max(1, ...r.nu.map(([, n]) => n));
		const a = axes(svg, { l: 46, t: 16, w: W - 64, h: H - 56 }, [-R - 0.1, 4], [0, maxNu + 1], {
			xticks: [-2, -1, 0, 1, 2, 3, 4].filter((x) => x >= -R - 0.1),
			yticks: Array.from({ length: maxNu + 2 }, (_, i) => i).filter((i) => maxNu < 12 || i % 2 === 0),
			xlabel: '(σ − ½)·L',
			ylabel: 'ν(σ)',
		});
		let d = '';
		r.nu.forEach(([s, n], i) => {
			const x = a.X((s - 0.5) * L), y = a.Y(n);
			d += i ? `H${x.toFixed(1)}V${y.toFixed(1)}` : `M${x.toFixed(1)},${y.toFixed(1)}`;
		});
		el('path', { d: d + `V${a.Y(0)}H${a.X(-R)}Z`, fill: ink.gold, 'fill-opacity': 0.25, stroke: ink.gold }, a.g);
		vline(a, 0, { stroke: ink.text, 'stroke-opacity': 0.5 });
		text(a.g, a.X(0) + 4, a.box.t + 12, 'σ = ½', { 'font-size': 11, fill: ink.muted });
		// the jumps of ν, located by bisection, are the real parts of the zeros
		for (const [beta] of r.jumps) el('line', { x1: a.X((beta - 0.5) * L), x2: a.X((beta - 0.5) * L), y1: a.Y(0), y2: a.Y(0) + 7, stroke: '#fff', 'stroke-width': 1.5 }, a.g);
		const lhs = 2 * Math.PI * r.sumBeta;
		const atHalf = r.nu.find(([s]) => s >= 0.5)?.[1] ?? 0;
		out.innerHTML = `T = ${T}, W = ${Wt.toFixed(2)}, σ₀ = ${s0.toFixed(4)}, y = T^θ = ${Math.exp(theta * L).toFixed(1)}. 2π Σ(β − σ₀) = <b>${lhs.toFixed(3)}</b> over ν(σ₀) = ${r.nu[0][1]} zero${r.nu[0][1] === 1 ? '' : 's'} in the box (white ticks; ${atHalf} with β ≥ ½), each β located by bisecting winding numbers. Boundary side: ∫log|f(σ₀+it)| = ${r.rhs.left.toFixed(3)}, −∫log|f(3+it)| = ${(-r.rhs.right).toFixed(3)}, top − bottom arg integrals = ${(r.rhs.top - r.rhs.bottom).toFixed(3)}; total <b>${r.rhs.total.toFixed(3)}</b>. (${r.ms.toFixed(0)} ms.)`;
		busy = false;
		if (again) {
			again = false;
			void run();
		}
	};
	const later = frameThrottle(() => void run());
	slider(fig.controls, 'height T', { min: 100, max: 1500, step: 10, value: T, format: (v) => String(v) }, (v) => {
		T = v;
		later();
	});
	slider(fig.controls, 'θ', { min: 0.05, max: 0.9, step: 0.01, value: theta, format: (v) => v.toFixed(2) }, (v) => {
		theta = v;
		later();
	});
	slider(fig.controls, 'R (σ₀ = ½ − R/L)', { min: 0.3, max: 2.5, step: 0.05, value: R, format: (v) => v.toFixed(2) }, (v) => {
		R = v;
		later();
	});
	fig.controls.appendChild(out);
	whenNear(host, () => void run());
}
