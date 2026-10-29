import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { threeSumScan, type ScanStep } from '../../../timeline/illustrations/threesum';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { rng } from '../math';

const W = 1100, H = 330;

// n distinct integers in [−R, R] with a few zero-sum triples planted
function instance(n: number, seed: number): number[] {
	const r = rng(seed);
	const R = Math.max(20, n * 2);
	const set = new Set<number>();
	while (set.size < n) {
		if (set.size + 3 <= n && r() < 0.15) {
			const a = Math.floor(r() * R) - R / 2, b = Math.floor(r() * R) - R / 2;
			const c = -(a + b);
			if (Math.abs(c) <= R && new Set([a, b, c, ...set]).size === set.size + 3) [a, b, c].forEach((v) => set.add(v));
		} else set.add(Math.floor(r() * (2 * R + 1)) - R);
	}
	return [...set].sort((p, q) => p - q);
}

export function scanFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 1',
		`The textbook ${tex`O(n^2)`} algorithm`,
		`Sort the numbers, fix the smallest unused one (red), and walk two pointers inwards over the rest: if the sum is too small, move the yellow pointer right; too large, move the blue one left. Each red choice costs at most ${tex`n`} steps, so ${tex`n`} choices cost at most ${tex`n^2`}. Every arc is a triple that sums to zero. Brute force would look at all ${tex`n^3/6`} triples.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const LY = 150, X0 = 40, X1 = W - 40;

	let n = 24, seed = 3, A: number[] = [], steps: ScanStep[] = [], k = 0, acc = 0, playing = true, rate = 6;
	let xOf = (v: number): number => v;

	const axis = el('g', {}, svg);
	const arcs = el('g', { fill: 'none', 'stroke-width': 1.6 }, svg);
	const dotsG = el('g', {}, svg);
	const ptrs = ['#e2574c', '#f2c14e', '#4d9de0'].map((c) => el('path', { fill: c }, svg));
	const eq = text(svg, X0, 40, '', { 'font-size': 22, fill: '#e4e4ea' });
	const found = text(svg, X0, 66, '', { 'font-size': 13, fill: '#5fad56' });

	// Work meters: steps so far against n² and n³/6
	const meters = el('g', {}, svg);
	const MY = 262;
	const bars = [
		{ label: 'two-pointer scan, steps so far', color: '#f2c14e' },
		{ label: 'n² / 2', color: '#6a6a7a' },
		{ label: 'brute force, n³ / 6 triples', color: '#f07a6e' },
	].map((b, i) => {
		text(meters, X0, MY + i * 22 - 4, b.label, { 'font-size': 11, fill: '#8a8a9a' });
		const bar = el('rect', { x: X0 + 240, y: MY + i * 22 - 14, height: 12, rx: 2, fill: b.color, opacity: 0.85 }, meters);
		const val = text(meters, 0, MY + i * 22 - 4, '', { 'font-size': 11, fill: '#d6d6e0' });
		return { bar, val };
	});

	const dots: SVGCircleElement[] = [];
	function load(): void {
		A = instance(n, seed);
		steps = threeSumScan(A).steps;
		k = 0;
		acc = 0;
		const lo = A[0], hi = A[A.length - 1];
		xOf = (v) => X0 + ((v - lo) / (hi - lo)) * (X1 - X0);
		axis.replaceChildren();
		el('line', { x1: X0 - 10, x2: X1 + 10, y1: LY, y2: LY, stroke: '#3a3a48' }, axis);
		if (lo < 0 && hi > 0) {
			el('line', { x1: xOf(0), x2: xOf(0), y1: LY - 8, y2: LY + 8, stroke: '#8a8a9a' }, axis);
			text(axis, xOf(0), LY + 22, '0', { 'text-anchor': 'middle', 'font-size': 11, fill: '#8a8a9a' });
		}
		dotsG.replaceChildren();
		dots.length = 0;
		A.forEach((v, j) => {
			dots.push(el('circle', { cx: xOf(v), cy: LY, r: 5 }, dotsG));
			text(dotsG, xOf(v), LY - (j % 2 ? 30 : 16), String(v), { 'text-anchor': 'middle', 'font-size': 11, fill: '#7a7a8a' });
		});
		draw();
	}

	function draw(): void {
		const s = steps[Math.min(k, steps.length - 1)];
		arcs.replaceChildren();
		let count = 0;
		for (let t = 0; t <= Math.min(k, steps.length - 1); t++) {
			const st = steps[t];
			if (st.sum !== 0) continue;
			const color = `hsl(${(count * 47 + 100) % 360} 65% 62%)`;
			count++;
			for (const [p, q] of [[A[st.i], A[st.lo]], [A[st.lo], A[st.hi]]]) {
				const r = (xOf(q) - xOf(p)) / 2;
				el('path', { d: `M${xOf(p)} ${LY + 7}A${r} ${Math.min(r, 80) * 0.85} 0 0 0 ${xOf(q)} ${LY + 7}`, stroke: color, 'stroke-opacity': 0.8 }, arcs);
			}
		}
		A.forEach((_, j) => dots[j].setAttribute('fill', j === s.i ? '#e2574c' : j === s.lo ? '#f2c14e' : j === s.hi ? '#4d9de0' : j < s.i ? '#2a3040' : '#5b6b8c'));
		[s.i, s.lo, s.hi].forEach((j, m) => {
			const x = xOf(A[j]);
			const y = LY - 44;
			ptrs[m].setAttribute('d', `M${x - 6} ${y - 9}L${x + 6} ${y - 9}L${x} ${y}Z`);
		});
		const f = (v: number): string => (v < 0 ? `(${v})` : String(v));
		eq.textContent = `${f(A[s.i])} + ${f(A[s.lo])} + ${f(A[s.hi])} = ${s.sum}   ${s.sum === 0 ? '✓ zero' : s.sum < 0 ? 'too small → move yellow right' : 'too large → move blue left'}`;
		eq.setAttribute('fill', s.sum === 0 ? '#5fad56' : '#e4e4ea');
		found.textContent = `${count} zero-sum triple${count === 1 ? '' : 's'} found`;

		const done = Math.min(k + 1, steps.length);
		const vals = [done, (n * n) / 2, (n * (n - 1) * (n - 2)) / 6];
		const max = vals[2];
		const full = X1 - X0 - 320;
		vals.forEach((v, i) => {
			const w = Math.max(1, (v / max) * full);
			bars[i].bar.setAttribute('width', w.toFixed(1));
			bars[i].val.setAttribute('x', (X0 + 248 + w).toFixed(1));
			bars[i].val.textContent = Math.round(v).toLocaleString('en');
		});
		status.textContent = `n = ${n} · step ${done} / ${steps.length}`;
	}

	const play = button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Play';
	});
	button(fig.controls, 'Step', () => {
		playing = false;
		play.textContent = 'Play';
		k = Math.min(k + 1, steps.length - 1);
		draw();
	});
	button(fig.controls, 'New numbers', () => {
		seed++;
		load();
	});
	slider(fig.controls, 'n', { min: 8, max: 40, step: 1, value: n }, (v) => {
		n = v;
		load();
	});
	slider(fig.controls, 'speed', { min: 1, max: 30, step: 1, value: rate, format: (v) => `${v}/s` }, (v) => (rate = v));
	spacer(fig.controls);
	const status = readout(fig.controls);

	load();
	whenVisible(svg, (_t, dt) => {
		if (!playing) return;
		acc += dt * rate;
		if (acc < 1) return;
		const adv = Math.floor(acc);
		acc -= adv;
		k += adv;
		if (k >= steps.length + rate * 2) k = 0; // hold the finished picture ~2 s, then restart
		draw();
	});
}
