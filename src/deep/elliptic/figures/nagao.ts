import { el, text, hsl } from '../../../overview/thumbs/svg';
import { readout } from '../../figure';
import { select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { bmod, countBSGS, curve, invariants, mulberry, primes, reduceShort, shortModel, type Curve } from '../math';
import { records } from '../records';
import { axes, chunked, polyline } from './plot';

// Figure 8: Mestre–Nagao sums. S(x) = (1/log x) Σ_{p ≤ x} a_p log p / p for
// curves of rank 0 to 11 with the smallest known conductors (Sutherland's
// table in Kim–Murty) and for the record curves.

interface Item {
	rank: number;
	label: string;
	E: Curve;
	on: boolean;
	x: number[];
	S: number[];
	logProd: number[];
	done: number; // largest prime processed
}

// [a1, a2, a3, a4, a6] from the appendix of Kim–Murty (Sutherland), ranks 0–11
const SMALL: [number, number[]][] = [
	[0, [0, -1, 1, 0, 0]],
	[1, [0, 0, 1, -1, 0]],
	[2, [0, 1, 1, -2, 0]],
	[3, [0, 0, 1, -7, 6]],
	[4, [1, -1, 0, -79, 289]],
	[5, [0, 0, 1, -79, 342]],
	[6, [1, 1, 0, -2582, 48720]],
	[7, [0, 0, 0, -10012, 346900]],
	[8, [1, -1, 0, -106384, 13075804]],
	[9, [1, -1, 0, -135004, 97151644]],
	[10, [0, 0, 1, -16312387, 25970162646]],
	[11, [0, 0, 1, -16359067, 26274178986]],
];

export function nagaoFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 8',
		'Many points mod p: the Mestre–Nagao sums',
		`For each curve, ${tex`a_p = p + 1 - N_p`} is counted exactly for every good prime up to ${tex`X`}, and the running value of ${tex`S(x) = \frac{1}{\log x}\sum_{p \le x} \frac{a_p \log p}{p}`} is drawn against ${tex`\log_{10} x`}. A curve with many rational points tends to have many points mod ${tex`p`}, so negative ${tex`a_p`}; Birch and Swinnerton-Dyer's original conjecture, ${tex`\prod_{p \le x} N_p/p \sim C(\log x)^r`}, implies ${tex`S(x) \to \tfrac12 - r`}, and Kim and Murty proved that if the limit exists at all it equals ${tex`\tfrac12 - r`} (with ${tex`r`} the analytic rank). The ticks at the right edge mark ${tex`\tfrac12 - r`}. By ${tex`10^5`} the small-conductor curves sit within about 0.2 of their marks for ranks 0–4 and within 2 up to rank 11; the record curves, with conductors of 140 to 180 digits, are still far above theirs: at ${tex`10^6`} all of ranks 28–32 sit near ${tex`-17`}. Convergence is slow, and selection matters: the record curves were found by searching for large values of sums like this one, so these plots are not independent evidence for the conjecture (Sutherland makes the same caveat).`,
	);
	const W = 560, H = 380;
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Mestre–Nagao sums against log x' }, fig.body);
	const g = el('g', {}, svg);
	const chips = document.createElement('div');
	chips.className = 'ell-chips';
	fig.body.appendChild(chips);
	const out = readout(fig.controls);
	const items: Item[] = [
		...SMALL.map(([r, a]) => ({ rank: r, label: `${r}`, E: curve(a), on: [0, 1, 2, 3, 5, 8, 11].includes(r), x: [], S: [], logProd: [], done: 0 })),
		...records.map((rec) => ({ rank: rec.rank, label: `${rec.rank}*`, E: curve(rec.ainvs), on: [28, 31].includes(rec.rank), x: [], S: [], logProd: [], done: 0 })),
	];
	let X = 100000;
	let stop: () => void = () => {};
	const color = (r: number): string => hsl(0.6 - (r / 32) * 0.62, 0.7, 0.62);

	// one generator over (item, prime) pairs, extending each selected item to X
	function start(): void {
		stop();
		let cur: { it: Item; list: number[]; k: number; s: number; lp: number; A: ReturnType<typeof shortModel>; disc: ReturnType<typeof invariants>['disc']; rnd: () => number } | null = null;
		const next = (): boolean => {
			const it = items.find((i) => i.on && i.done < X);
			if (!it) return false;
			const sm = shortModel(it.E);
			cur = { it, list: primes(X, Math.max(5, it.done + 1)), k: 0, s: 0, lp: 0, A: sm, disc: invariants(it.E).disc, rnd: mulberry(it.rank + 1) };
			const n = it.x.length;
			if (n) {
				cur.s = it.S[n - 1] * Math.log(it.x[n - 1]);
				cur.lp = it.logProd[n - 1];
			}
			return true;
		};
		next();
		stop = chunked(
			() => {
				if (!cur) return true;
				const c = cur;
				if (c.k >= c.list.length) {
					c.it.done = X;
					if (!next()) return true;
					return false;
				}
				const p = c.list[c.k++];
				if (bmod(c.disc.n, p) === 0 || bmod(c.disc.d, p) === 0) return false;
				const Ep = reduceShort(c.A.A, c.A.B, p);
				if (!Ep) return false;
				const a = p + 1 - countBSGS(Ep, c.rnd);
				c.s += (a * Math.log(p)) / p;
				c.lp += Math.log((p + 1 - a) / p);
				c.it.x.push(p);
				c.it.S.push(c.s / Math.log(p));
				c.it.logProd.push(c.lp);
				c.it.done = p;
				return false;
			},
			draw,
		);
	}

	function draw(): void {
		g.replaceChildren();
		const on = items.filter((i) => i.on);
		const minS = Math.min(-2, ...on.map((i) => 0.5 - i.rank)) - 1;
		const lx = Math.log10(X);
		const ax = axes(g, { x0: 50, y0: 26, w: 450, h: 308 }, [1, lx], [minS, 2], {
			xticks: Array.from({ length: Math.floor(lx) }, (_, i) => i + 1),
			xfmt: (v) => `10${'⁰¹²³⁴⁵⁶'[v]}`,
			yticks: Array.from({ length: Math.floor((2 - minS) / 5) + 1 }, (_, i) => -5 * i).filter((v) => v >= minS),
			xlabel: 'x (log scale)',
			ylabel: 'S(x)',
		});
		for (const it of on) {
			const c = color(it.rank);
			const pts: [number, number][] = [];
			const step = Math.max(1, Math.floor(it.x.length / 600));
			for (let i = 0; i < it.x.length; i += i < 300 ? 1 : step) if (it.x[i] >= 10) pts.push([ax.X(Math.log10(it.x[i])), ax.Y(it.S[i])]);
			if (it.x.length) pts.push([ax.X(Math.log10(it.x.at(-1)!)), ax.Y(it.S.at(-1)!)]);
			polyline(g, pts, { stroke: c, 'stroke-width': it.label.endsWith('*') ? 2 : 1.4 });
			const yT = ax.Y(0.5 - it.rank);
			el('line', { x1: ax.X(lx), x2: ax.X(lx) + 8, y1: yT, y2: yT, stroke: c, 'stroke-width': 2 }, g);
			text(g, ax.X(lx) + 10, yT + 4, it.label, { 'font-size': 10, fill: c });
		}
		const busy = on.find((i) => i.done < X);
		out.textContent = `${busy ? `counting a_p for rank ${busy.rank}${busy.label.endsWith('*') ? ' (record)' : ''}: p = ${busy.done.toLocaleString('en')} of ${X.toLocaleString('en')}…  ` : 'done.  '}${on
			.filter((i) => i.x.length)
			.map((i) => `r = ${i.rank}: S = ${i.S.at(-1)!.toFixed(2)}`)
			.join(' · ')}`;
		chips.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(items[i].on)));
	}

	items.forEach((it) => {
		const b = document.createElement('button');
		b.textContent = it.label.endsWith('*') ? `${it.rank}★` : String(it.rank);
		b.title = it.label.endsWith('*') ? `record curve of rank ≥ ${it.rank}` : `smallest known conductor, rank ${it.rank}`;
		b.style.borderColor = color(it.rank);
		b.addEventListener('click', () => {
			it.on = !it.on;
			start();
			draw();
		});
		chips.appendChild(b);
	});
	select(fig.controls, 'Primes up to', ['10⁵', '10⁴', '10⁶ (slow: ~10 s per curve)'], (i) => {
		X = [100000, 10000, 1000000][i];
		// shrinking X keeps the computed prefix; drop the excess for drawing
		for (const it of items) {
			if (it.done > X) {
				const k = it.x.findIndex((p) => p > X);
				if (k >= 0) {
					it.x.length = k;
					it.S.length = k;
					it.logProd.length = k;
				}
				it.done = X;
			}
		}
		start();
		draw();
	});
	fig.controls.append(out);
	new IntersectionObserver((entries, obs) => {
		if (entries[0].isIntersecting) {
			obs.disconnect();
			start();
		}
	}).observe(fig.root);
	draw();
}
