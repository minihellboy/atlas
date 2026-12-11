import { tex } from '../../../tex';
import { panel, select, studyFigure } from '../../study';
import { grcar, jordan, mulberry32, randomGaussian, scaled, shifted, toeplitz, toMsg, type CMat } from '../math';
import type { Job, Reply } from '../worker';
import { big, C, chartAxes, label, legend, line, num, pow10, powTicks, spawn, svgIn, TE_17_7, whenNear } from './common';

const TAYLOR: { name: string; make: () => CMat }[] = [
	{ name: '3 × Jordan block, n = 12', make: () => scaled(jordan(12), 3) },
	{ name: 'Grcar, n = 32', make: () => grcar(32) },
	{ name: 'Trefethen–Embree (17.7)', make: TE_17_7 },
];

const GMRES: { name: string; make: () => CMat; note: string }[] = [
	{ name: '2I + G/2, n = 150 (Trefethen–Bau Ex. 35.1)', make: () => shifted(scaled(randomGaussian(150, mulberry32(35)), 0.5), 2), note: 'complex Gaussian G with entries of variance 1/n' },
	{ name: 'I + 0.9 × shift, n = 100', make: () => shifted(toeplitz(100, { 1: 0.9 }), 1), note: 'a single eigenvalue, 1, and W(A) a disc of radius about 0.9' },
	{ name: 'Grcar, n = 100', make: () => grcar(100), note: '0 lies in W(A), so the W(A) bound says nothing' },
	{ name: 'I + Grcar, n = 100', make: () => shifted(grcar(100), 1), note: 'the same matrix shifted so that W(A) just avoids 0' },
];

// Figure 10: the theorem applies to any function holomorphic on W(A), not only
// polynomials. Left: Taylor approximation of e^A, with the true error, the
// Crouzeix bound and the eigenvalue-only estimate. Right: GMRES residuals against
// 2ρ^k, where ρ is the best rate of (1 − z/c)^k on W(A).
export function beyondFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 10',
		'Beyond polynomials: the exponential and GMRES',
		`Left: ${tex`p_k`} is the Taylor polynomial of degree ${tex`k`} of ${tex`e^z`}. Green: the true error ${tex`\|e^A - p_k(A)\|`}, with ${tex`e^A`} computed by scaling and squaring. Blue: the bound ${tex`2\max_{z \in W(A)}|e^z - p_k(z)|`} that the theorem gives. Gold: the same maximum over the eigenvalues only, which is what one would use if ${tex`A`} were normal; for the nilpotent Jordan block it is exactly zero for every ${tex`k`}, while the true error is of order one up to ${tex`k \approx 6`} (it vanishes from ${tex`k = 11`} on, since ${tex`A^{12} = 0`}). Right: a GMRES run on ${tex`Ax = b`} with random ${tex`b`} (green: ${tex`\|r_k\|/\|b\|`}). Since ${tex`\|r_k\| \le \min_{p(0)=1}\|p(A)b\|`}, the theorem gives ${tex`\|r_k\|/\|b\| \le 2\min_{p(0)=1}\max_{W(A)}|p| \le 2\rho^k`}, with ${tex`\rho = \min_c \max_{z\in W(A)}|1 - z/c|`} (blue). The same construction with the eigenvalues in place of ${tex`W(A)`} (gold) is not a bound. When ${tex`0 \in W(A)`}, ${tex`\rho \ge 1`} and the bound is empty, although GMRES may still converge.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const left = panel(grid, 'Taylor approximation of e^A');
	const right = panel(grid, 'GMRES');
	const W = 480, H = 360;
	const svgL = svgIn(left, W, H, 'Errors of Taylor approximations of the matrix exponential');
	const svgR = svgIn(right, W, H, 'GMRES residual norms with bounds');
	const noteL = document.createElement('p');
	noteL.className = 'cz-status';
	left.appendChild(noteL);
	const keyR = document.createElement('ul');
	keyR.className = 'cz-key';
	right.appendChild(keyR);
	const noteR = document.createElement('p');
	noteR.className = 'cz-status';
	right.appendChild(noteR);
	const item = (colour: string, dash: boolean, text: string): string => `<li><i style="background:${dash ? `repeating-linear-gradient(90deg, ${colour} 0 4px, transparent 4px 7px)` : colour}"></i>${text}</li>`;

	let ti = 0, gi = 0;
	let tData: Extract<Reply, { type: 'beyond' }> | null = null;
	let gData: Extract<Reply, { type: 'beyond' }> | null = null;
	let wT: Worker | null = null, wG: Worker | null = null;
	let tId = 0, gId = 0;

	function runT(): void {
		tData = null;
		drawL();
		if (!wT) return;
		tId++;
		const job: Job = { type: 'beyond', id: tId, mat: toMsg(TAYLOR[ti].make()), K: 30, gmres: false, seed: 0 };
		wT.postMessage(job);
	}
	function runG(): void {
		gData = null;
		drawR();
		if (!wG) return;
		gId++;
		const job: Job = { type: 'beyond', id: gId, mat: toMsg(GMRES[gi].make()), K: 60, gmres: true, seed: 7 };
		wG.postMessage(job);
	}

	function drawL(): void {
		svgL.replaceChildren();
		if (!tData) {
			label(svgL, 40, 50, 'computing…', 13, C.muted);
			noteL.textContent = '';
			return;
		}
		const d = tData;
		const K = d.err.length - 1;
		const ch = chartAxes(svgL, { l: 56, t: 26, w: W - 76, h: H - 70 }, [0, K], [1e-16, 1e3], {
			ylog: true,
			xticks: [0, 5, 10, 15, 20, 25, 30],
			yticks: powTicks(1e-16, 1e3, 3),
			yfmt: pow10,
			xlabel: 'degree k',
		});
		const floor = (v: number): number => Math.max(v, 1e-16);
		line(ch, d.onW.map((v, k) => [k, floor(2 * v)]), { stroke: C.blue, 'stroke-width': 1.8, 'stroke-dasharray': '6 4' });
		line(ch, d.onSpec.map((v, k) => [k, floor(v)]), { stroke: C.gold, 'stroke-width': 1.6, 'stroke-dasharray': '3 3' });
		line(ch, d.err.map((v, k) => [k, floor(v)]), { stroke: C.green, 'stroke-width': 2.4 });
		legend(svgL, 76, H - 128, [
			['‖e^A − p_k(A)‖', C.green],
			['2 max_W |e^z − p_k|', C.blue, '6 4'],
			['max over eigenvalues', C.gold, '3 3'],
		]);
		let worst = 0;
		d.err.forEach((v, k) => {
			if (v > 1e-12) worst = Math.max(worst, v / (2 * d.onW[k]));
		});
		noteL.textContent = `largest ratio of true error to the bound: ${num(worst, 3)} (≤ 1); numerical radius ${num(d.range.radius, 3)}; computed in ${(d.ms / 1000).toFixed(2)} s. Values below 10⁻¹⁶ are drawn at 10⁻¹⁶.`;
	}

	function drawR(): void {
		svgR.replaceChildren();
		if (!gData) {
			label(svgR, 40, 50, 'computing W(A) and running GMRES…', 13, C.muted);
			noteR.textContent = GMRES[gi].note;
			keyR.innerHTML = '';
			return;
		}
		const d = gData;
		const K = 60;
		const ch = chartAxes(svgR, { l: 56, t: 26, w: W - 76, h: H - 70 }, [0, K], [1e-16, 10], {
			ylog: true,
			xticks: [0, 10, 20, 30, 40, 50, 60],
			yticks: powTicks(1e-16, 10, 3),
			yfmt: pow10,
			xlabel: 'step k',
		});
		const ks = Array.from({ length: K + 1 }, (_, k) => k);
		if (d.rho < 1) line(ch, ks.map((k) => [k, 2 * d.rho ** k]), { stroke: C.blue, 'stroke-width': 1.8, 'stroke-dasharray': '6 4' });
		else line(ch, [[0, 2], [K, 2]], { stroke: C.blue, 'stroke-width': 1.8, 'stroke-dasharray': '6 4' });
		if (d.specRho < 1) line(ch, ks.map((k) => [k, Math.max(1e-16, d.specRho ** k)]), { stroke: C.gold, 'stroke-width': 1.6, 'stroke-dasharray': '3 3' });
		line(ch, d.err.map((v, k) => [k, Math.max(v, 1e-16)]), { stroke: C.green, 'stroke-width': 2.4 });
		let ok = true;
		// residuals below 10⁻¹³ are rounding error, not convergence
		if (d.rho < 1) d.err.forEach((v, k) => (ok &&= v <= 2 * d.rho ** k * (1 + 1e-9) + 1e-13));
		keyR.innerHTML = [
			item(C.green, false, '‖r_k‖ / ‖b‖, GMRES'),
			item(C.blue, true, d.rho < 1 ? `2ρᵏ with ρ = ${num(d.rho, 3)} from W(A): a bound` : `ρ = ${num(d.rho, 3)} ≥ 1 from W(A): no bound`),
			item(C.gold, true, `ρ_λᵏ with ρ_λ = ${num(d.specRho, 3)} from the eigenvalues: not a bound`),
		].join('');
		noteR.innerHTML = `${GMRES[gi].note}. κ(V) = ${Number.isFinite(d.kappa) ? big(d.kappa) : '∞ (numerically)'}. ${d.rho < 1 ? (ok ? '<span class="cz-ok">Every residual above the rounding level 10⁻¹³ lies below 2ρᵏ.</span>' : '<span class="cz-bad">A residual exceeds 2ρᵏ.</span>') : ''} Computed in ${(d.ms / 1000).toFixed(2)} s.`;
	}

	select(fig.controls, 'exponential', TAYLOR.map((t) => t.name), (i) => {
		ti = i;
		runT();
	});
	select(fig.controls, 'GMRES', GMRES.map((g) => g.name), (i) => {
		gi = i;
		runG();
	});
	drawL();
	drawR();
	whenNear(fig.root, () => {
		wT = spawn();
		wG = spawn();
		wT.onmessage = (e: MessageEvent<Reply>) => {
			if (e.data.type === 'beyond' && e.data.id === tId) {
				tData = e.data;
				drawL();
			}
		};
		wG.onmessage = (e: MessageEvent<Reply>) => {
			if (e.data.type === 'beyond' && e.data.id === gId) {
				gData = e.data;
				drawR();
			}
		};
		runT();
		runG();
	});
}
