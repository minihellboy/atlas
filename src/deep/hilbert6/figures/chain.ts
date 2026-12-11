import { el, text } from '../../../overview/thumbs/svg';
import { figure, wideHost } from '../../figure';
import { C, choice } from '../plot';

const BASE = import.meta.env.BASE_URL;

type Kind = 'short' | 'long' | 'linear' | 'fluid' | 'preprint';
interface Result {
	year: string;
	who: string;
	step: 0 | 1 | 2; // 0: Newton → Boltzmann, 1: Boltzmann → fluid, 2: Newton → fluid directly
	kind: Kind;
	what: string;
}

const KIND: Record<Kind, [string, string]> = {
	short: ['short time or near vacuum', C.blue],
	long: ['as long as the solution exists', C.gold],
	linear: ['linearised, at equilibrium', C.violet],
	fluid: ['hydrodynamic limit', C.green],
	preprint: ['2026 preprint, not checked here', C.muted],
};

// Every entry is stated as in the source it cites (see the Sources section)
const RESULTS: Result[] = [
	{ year: '1975', who: 'Lanford', step: 0, kind: 'short', what: 'Hard spheres in ℝ³ follow Boltzmann’s equation in the Boltzmann–Grad limit for a fraction of the mean free time (Lecture Notes in Physics 38). The argument was completed and made quantitative by Gallagher, Saint-Raymond and Texier.' },
	{ year: '1986–89', who: 'Illner–Pulvirenti', step: 0, kind: 'short', what: 'Global in time, but only for a rare cloud of particles expanding into vacuum, where the collision rate is small (Comm. Math. Phys. 105 and 121).' },
	{ year: '2013', who: 'Gallagher–Saint-Raymond–Texier', step: 0, kind: 'short', what: 'A complete proof of Lanford’s theorem for hard spheres and short-range potentials in ℝᵈ, d ≥ 2, with explicit rates, including the control of recollisions; valid for a fraction of the mean time to a first collision (arXiv:1208.5753; EMS 2014).' },
	{ year: '2017', who: 'Bodineau–Gallagher–Saint-Raymond', step: 2, kind: 'linear', what: 'Hard spheres close to equilibrium lead to the linear Stokes–Fourier equations, by passing through a linearised Boltzmann equation with an L² analysis of the Boltzmann–Grad limit (Annals of PDE 3). The same authors derived Brownian motion this way (Invent. Math. 2016).' },
	{ year: '2024', who: 'Deng–Hani–Ma', step: 0, kind: 'long', what: 'Hard spheres in ℝᵈ, d ≥ 2, from the grand canonical ensemble: every s-particle correlation function with s ≤ |log ε| is within εᶿ in L¹ of the product of Boltzmann solutions, on any interval [0, t_fin] on which the Boltzmann solution exists with Gaussian bounds (arXiv:2408.07818, v3 2025, Theorem 1).' },
	{ year: '2025', who: 'Deng–Hani–Ma', step: 0, kind: 'long', what: 'The same conclusion on the torus 𝕋ᵈ, d = 2, 3, where α = Nεᵈ⁻¹, the Gaussian bound A and the final time t_fin may grow with N, provided max(1, α)·max(1, A)·max(1, t_fin) ≪ √(log |log ε|) (arXiv:2503.01800, Theorem 1).' },
	{ year: '2026', who: 'Hua', step: 0, kind: 'preprint', what: 'A periodic long-time Boltzmann–Grad limit in every fixed dimension d ≥ 4 (arXiv:2609.29566). Read only in abstract here.' },
	{ year: '2026', who: 'Deng–Jiang–Wu', step: 0, kind: 'preprint', what: 'The long-time derivation extended from hard spheres to short-range repulsive potentials (arXiv:2611.20208). Read only in abstract here.' },
	{ year: '1912', who: 'Hilbert', step: 1, kind: 'fluid', what: 'Hilbert’s expansion f = Σ δⁿ Fₙ in the Knudsen number, whose leading term is a local Maxwellian with (ρ, u, T) solving compressible Euler (Math. Ann. 72).' },
	{ year: '1916–17', who: 'Chapman, Enskog', step: 1, kind: 'fluid', what: 'The Chapman–Enskog expansion: the next order gives the Navier–Stokes–Fourier equations with viscosity and heat conductivity computed from the collision kernel.' },
	{ year: '1978–80', who: 'Nishida; Caflisch', step: 1, kind: 'fluid', what: 'Boltzmann solutions converge to a given smooth solution of the compressible Euler equations as the Knudsen number goes to zero (Comm. Math. Phys. 61; Comm. Pure Appl. Math. 33).' },
	{ year: '1989–91', who: 'De Masi–Esposito–Lebowitz; Bardos–Ukai', step: 1, kind: 'fluid', what: 'Incompressible Euler and Navier–Stokes limits for smooth solutions near equilibrium (Comm. Pure Appl. Math. 42; Math. Models Methods Appl. Sci. 1).' },
	{ year: '1991–93', who: 'Bardos–Golse–Levermore', step: 1, kind: 'fluid', what: 'The program for weak solutions: formal derivations of the fluid limits from the scalings of the Boltzmann equation, and convergence proofs from DiPerna–Lions renormalised solutions under extra assumptions (J. Stat. Phys. 63; Comm. Pure Appl. Math. 46).' },
	{ year: '2004', who: 'Golse–Saint-Raymond', step: 1, kind: 'fluid', what: 'Renormalised solutions of Boltzmann’s equation converge to Leray solutions of incompressible Navier–Stokes, for bounded collision kernels, with no extra assumption (Invent. Math. 155).' },
	{ year: '2009–20', who: 'Guo–Jang–Jiang; Gallagher–Tristani', step: 1, kind: 'fluid', what: 'Local Hilbert expansion for compressible Euler (Kinet. Relat. Models 2); convergence of smooth solutions to Navier–Stokes–Fourier with a rate (Ann. Henri Lebesgue 3). These are the inputs Deng–Hani–Ma use.' },
	{ year: '2025', who: 'Deng–Hani–Ma', step: 2, kind: 'long', what: 'Theorems 2 and 3 of arXiv:2503.01800, on 𝕋ᵈ, d = 2, 3, with α = 1/δ. Near a global Maxwellian, the empirical velocity and density fluctuations, divided by δ, converge in probability to a given smooth solution of incompressible Navier–Stokes–Fourier on times of order T_fin/δ. For a given smooth solution of compressible Euler on [0, T_fin], the one-particle density is within O(δ) of the local Maxwellian with that density, velocity and temperature. Both hold in the iterated limit ε → 0 then δ → 0, or jointly provided max(1, 1/δ)·max(1, T_fin/δ) ≪ √(log |log ε|).' },
];

// Figure 9: the chain of theorems from Newton to the fluid equations
export function chainFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 9',
		'Newton → Boltzmann → fluids: what is proved',
		`The three levels and the theorems that connect them, by year. Colours give the scope of each result. Click a result to read its statement as its source gives it; <b>filter</b> shows one link of the chain at a time. The dashed arrow round the bottom is the composite: Deng, Hani and Ma's 2025 theorems combine their long-time Boltzmann–Grad limit with the hydrodynamic limits of Caflisch, Guo–Jang–Jiang and Gallagher–Tristani. The fluid equations at the right are where the <a href="${BASE}deep/navierstokes/">Navier–Stokes deep dive</a> starts.`,
	);
	const host2 = wideHost(fig.body, 760);
	const svg = el('svg', { viewBox: '0 0 1000 482', role: 'img', 'aria-label': 'Diagram of theorems from particles to Boltzmann to fluid equations' }, host2);
	const detail = document.createElement('div');
	detail.className = 'h6-detail';
	fig.body.appendChild(detail);
	let filter: 'all' | '0' | '1' | '2' = 'all';
	let sel = RESULTS.findIndex((r) => r.who === 'Deng–Hani–Ma');

	choice<'all' | '0' | '1' | '2'>(fig.controls, [['all', 'all'], ['0', 'Newton → Boltzmann'], ['1', 'Boltzmann → fluids'], ['2', 'Newton → fluids']], 'all', (v) => {
		filter = v;
		draw();
	});

	function node(x: number, y: number, w: number, h: number, title: string, sub: string, col: string, href?: string): void {
		const g = el('g', {}, svg);
		el('rect', { x, y, width: w, height: h, rx: 10, fill: '#15151d', stroke: col, 'stroke-width': 1.6 }, g);
		text(g, x + w / 2, y + 24, title, { 'font-size': 16, fill: '#ececf4', 'text-anchor': 'middle', 'font-family': 'Georgia, serif' });
		sub.split('\n').forEach((s, i) => text(g, x + w / 2, y + 44 + i * 15, s, { 'font-size': 11.5, fill: C.muted, 'text-anchor': 'middle', 'font-family': 'system-ui, sans-serif' }));
		if (href) {
			const a = el('a', { href }, g);
			text(a, x + w / 2, y + h - 10, 'deep dive →', { 'font-size': 11.5, fill: C.blue, 'text-anchor': 'middle', 'font-family': 'system-ui, sans-serif' });
		}
	}

	function arrow(x1: number, y1: number, x2: number, y2: number, col: string): void {
		el('line', { x1, y1, x2, y2, stroke: col, 'stroke-width': 1.6 }, svg);
		const a = Math.atan2(y2 - y1, x2 - x1);
		el('path', { d: `M${x2},${y2} L${x2 - 9 * Math.cos(a - 0.4)},${y2 - 9 * Math.sin(a - 0.4)} L${x2 - 9 * Math.cos(a + 0.4)},${y2 - 9 * Math.sin(a + 0.4)} Z`, fill: col }, svg);
	}

	function pills(list: number[], x: number, y: number, w: number): void {
		list.forEach((ri, k) => {
			const r = RESULTS[ri];
			const yy = y + k * 27;
			const g = el('g', { style: 'cursor:pointer' }, svg);
			const col = KIND[r.kind][1];
			el('rect', { x, y: yy, width: w, height: 22, rx: 11, fill: ri === sel ? col : '#15151d', stroke: col, 'stroke-width': 1.2, opacity: filter === 'all' || filter === String(r.step) ? 1 : 0.25 }, g);
			text(g, x + 10, yy + 15, `${r.year}  ${r.who}`, { 'font-size': 11.5, fill: ri === sel ? '#0b0b0f' : '#dcdce6', 'font-family': 'system-ui, sans-serif' });
			g.addEventListener('click', () => {
				sel = ri;
				draw();
			});
		});
	}

	function draw(): void {
		svg.replaceChildren();
		node(20, 20, 200, 110, 'Newton', 'N hard spheres of diameter ε\nelastic collisions\nreversible', C.text);
		node(400, 20, 200, 110, 'Boltzmann', 'one-particle density f(t, x, v)\n∂ₜf + v·∇ₓf = αQ(f, f)\nH decreases', C.text);
		node(780, 20, 200, 110, 'Fluids', 'compressible Euler (ρ, u, T)\nincompressible Navier–Stokes–\nFourier', C.text, `${BASE}deep/navierstokes/`);
		arrow(220, 75, 398, 75, C.muted);
		arrow(600, 75, 778, 75, C.muted);
		text(svg, 309, 66, 'ε → 0, Nεᵈ⁻¹ = α fixed', { 'font-size': 11.5, fill: C.muted, 'text-anchor': 'middle', 'font-family': 'system-ui, sans-serif' });
		text(svg, 689, 66, 'α → ∞ (Knudsen → 0)', { 'font-size': 11.5, fill: C.muted, 'text-anchor': 'middle', 'font-family': 'system-ui, sans-serif' });
		const s0 = RESULTS.map((r, i) => [r, i] as const).filter(([r]) => r.step === 0).map(([, i]) => i);
		const s1 = RESULTS.map((r, i) => [r, i] as const).filter(([r]) => r.step === 1).map(([, i]) => i);
		const s2 = RESULTS.map((r, i) => [r, i] as const).filter(([r]) => r.step === 2).map(([, i]) => i);
		pills(s0, 120, 150, 290);
		pills(s1, 590, 150, 290);
		// the composite arrow
		el('path', { d: 'M60,130 L60,440 L940,440 L940,138', fill: 'none', stroke: C.gold, 'stroke-width': 1.6, 'stroke-dasharray': '6 4' }, svg);
		el('path', { d: 'M940,132 L934,144 L946,144 Z', fill: C.gold }, svg);
		text(svg, 500, 364, 'directly from particles to fluid equations', { 'font-size': 11.5, fill: C.gold, 'text-anchor': 'middle', 'font-family': 'system-ui, sans-serif' });
		pills(s2, 300, 376, 400);
		// legend
		let lx = 20;
		Object.values(KIND).forEach(([label, col]) => {
			const x = lx;
			lx += label.length * 5.9 + 44;
			el('circle', { cx: x + 6, cy: 466, r: 5, fill: col }, svg);
			text(svg, x + 16, 470, label, { 'font-size': 11, fill: C.muted, 'font-family': 'system-ui, sans-serif' });
		});
		const r = RESULTS[sel];
		detail.innerHTML = `<b style="color:${KIND[r.kind][1]}">${r.year} · ${r.who}</b> <span class="h6-tag">${KIND[r.kind][0]}</span><br>${r.what}`;
	}

	draw();
}
