import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { button, readout, slider } from '../../figure';
import { ink, select, studyFigure } from '../../study';
import { certificate, coverSearch, coveredBy, greedyClasses, mulberry32, primeNeighbours, primesUpTo, uncovered } from '../math';
import { fmtInt } from '../plot';

const XS = [5, 7, 11, 13, 17, 19, 23];
const ROW_COLORS = ['#6fb3f2', '#5fd3a6', '#f2c14e', '#b48cf2', '#f07a6e', '#7fd0e0', '#e8a0c8', '#c8d870', '#f0a868'];

// Figure 3: choose one residue class per prime and cover [1, y]. Rows are
// primes, columns are 1..y; the bottom row is the union. Survivors can be
// mopped up by fresh primes > x, one each. A full cover gives, by the
// Chinese remainder theorem, an N with N + 1, …, N + y all composite.
export function coverFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 3',
		'Covering an interval with one residue class per prime',
		`Each row is a prime ${tex`p \le x`}; click a cell in a row to choose the class ${tex`a_p \equiv n \pmod p`} through that cell, and every ${tex`p`}-th cell lights up. The bottom row is the union: green is covered, red is a survivor. <b>Zeros</b> chooses ${tex`a_p = 0`} (only ${tex`1`} and the primes in ${tex`(x, y]`} survive); <b>greedy</b> lets each prime in turn take its richest class; <b>optimal</b> runs the exact search of Figure 4, which either finds a cover or proves none exists. <b>Mop up</b> spends one fresh prime ${tex`> x`} on each survivor, which is how every construction finishes. Once nothing survives, the Chinese remainder theorem gives ${tex`N \equiv -a_p \pmod p`} for every prime used, and then ${tex`p \mid N + k`} for each ${tex`k`} in its class: the certificate below checks all ${tex`y`} divisibilities in BigInt arithmetic and shows the true prime gap around the run.`,
	);
	const wrap = document.createElement('div');
	wrap.className = 'pg-scroll';
	fig.body.appendChild(wrap);
	const cert = document.createElement('div');
	cert.className = 'pg-cert';
	fig.body.appendChild(cert);

	let x = 13, y = 21;
	let primes = primesUpTo(x);
	let classes: (number | null)[] = primes.map(() => null);
	let extra: { p: number; a: number }[] = [];
	let note = '';
	const rng = mulberry32(7);
	const CW = 17, RH = 22, LW = 92;

	const svg = el('svg', { role: 'img', 'aria-label': 'Residue classes covering an interval' }, wrap);

	function allPrimes(): { ps: number[]; cs: (number | null)[] } {
		return { ps: [...primes, ...extra.map((e) => e.p)], cs: [...classes, ...extra.map((e) => e.a)] };
	}

	function draw(): void {
		const rows = primes.length + extra.length;
		const W = LW + y * CW + 12, H = 26 + (rows + 1) * RH + 18;
		svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
		svg.style.width = `${W}px`;
		svg.style.maxWidth = 'none';
		svg.replaceChildren();
		for (let n = 1; n <= y; n++) if (n === 1 || n % 5 === 0) text(svg, LW + (n - 0.5) * CW, 16, String(n), { 'font-size': 10, 'text-anchor': 'middle', fill: ink.muted });
		const { ps, cs } = allPrimes();
		ps.forEach((p, i) => {
			const yy = 24 + i * RH;
			const isExtra = i >= primes.length;
			const col = isExtra ? ink.muted : ROW_COLORS[i % ROW_COLORS.length];
			const a = cs[i];
			text(svg, 6, yy + 15, `p=${p}`, { 'font-size': 11.5, fill: col });
			text(svg, 50, yy + 15, a === null ? 'a=–' : `a=${a}`, { 'font-size': 11.5, fill: a === null ? ink.muted : col });
			for (let n = 1; n <= y; n++) {
				const on = a !== null && (n - a) % p === 0;
				const r = el('rect', { x: LW + (n - 1) * CW + 1, y: yy + 2, width: CW - 2, height: RH - 4, rx: 2, fill: on ? col : 'transparent', 'fill-opacity': on ? 0.85 : 0, stroke: n % p === (a ?? -1) % p ? col : ink.line, 'stroke-opacity': on ? 0 : 0.6 }, svg);
				if (!isExtra) {
					r.style.cursor = 'pointer';
					r.addEventListener('click', () => {
						classes[i] = classes[i] === n % p ? null : n % p;
						extra = [];
						note = '';
						draw();
					});
				}
			}
		});
		const uy = 24 + rows * RH + 6;
		text(svg, 6, uy + 15, 'union', { 'font-size': 11.5, fill: ink.text });
		let open = 0;
		for (let n = 1; n <= y; n++) {
			const c = coveredBy(n, ps, cs);
			if (c < 0) open++;
			el('rect', { x: LW + (n - 1) * CW + 1, y: uy + 2, width: CW - 2, height: RH - 4, rx: 2, fill: c >= 0 ? '#2b5a49' : '#4a1f1c', stroke: c >= 0 ? ink.green : ink.red }, svg);
		}
		const used = cs.filter((a) => a !== null).length;
		out.textContent = `x = ${x}: ${primes.length} primes${extra.length ? ` + ${extra.length} mop-up primes` : ''}, ${used} classes chosen; ${open} of ${y} positions survive.${note ? ' ' + note : ''}`;
		drawCert(open === 0, ps, cs);
	}

	function drawCert(full: boolean, ps: number[], cs: (number | null)[]): void {
		if (!full) {
			cert.innerHTML = `<p class="study-note">Certificate: appears when every position is covered.</p>`;
			return;
		}
		const use = ps.map((p, i) => [p, cs[i]] as const).filter(([, a]) => a !== null) as [number, number][];
		const c = certificate(use.map(([p]) => p), use.map(([, a]) => a), y);
		const { below, above } = primeNeighbours(c.N + 1n);
		const chips = c.witness.map((p, k) => `<span>N+${k + 1}: <b>${p}</b></span>`).join('');
		cert.innerHTML = `<p>${c.ok ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>'} N = ${fmtInt(c.N)} (mod ${fmtInt(c.M)}). Each N + k is divisible by the prime shown and larger than it, so all ${y} are composite. The primes around: ${fmtInt(below)} and ${fmtInt(above)}, a gap of ${fmtInt(above - below)}.</p><div class="pg-chips">${chips}</div>`;
	}

	function reset(newX: number): void {
		x = newX;
		primes = primesUpTo(x);
		classes = primes.map(() => null);
		extra = [];
		note = '';
	}

	select(fig.controls, 'Primes up to', XS.map((v) => `x = ${v}`), (i) => {
		reset(XS[i]);
		draw();
	}).selectedIndex = XS.indexOf(x);
	slider(fig.controls, 'y', { min: 4, max: 60, step: 1, value: y }, (v) => {
		y = v;
		extra = [];
		note = '';
		draw();
	});
	button(fig.controls, 'Zeros', () => {
		classes = primes.map(() => 0);
		extra = [];
		note = '';
		draw();
	});
	button(fig.controls, 'Greedy', () => {
		classes = greedyClasses(y, primes);
		extra = [];
		note = '';
		draw();
	});
	button(fig.controls, 'Random', () => {
		classes = primes.map((p) => Math.floor(rng() * p));
		extra = [];
		note = '';
		draw();
	});
	button(fig.controls, 'Optimal', () => {
		const r = coverSearch(y, primes);
		extra = [];
		if (r.classes) {
			classes = r.classes;
			note = `Exact search: a cover exists (${fmtInt(r.nodes)} nodes).`;
		} else {
			note = r.complete ? `Exact search: no choice of classes covers [1, ${y}] (${fmtInt(r.nodes)} nodes); y must be below j(P) = ${jFor()}.` : 'Search limit reached.';
		}
		draw();
	});
	button(fig.controls, 'Mop up', () => {
		const { ps, cs } = allPrimes();
		const left = uncovered(y, ps, cs);
		let q = Math.max(x, ...extra.map((e) => e.p));
		for (const n of left) {
			do q++;
			while (!isPrime(q));
			extra.push({ p: q, a: n % q });
		}
		note = left.length ? `Each survivor got its own prime > ${x}.` : '';
		draw();
	});
	button(fig.controls, 'Clear', () => {
		reset(x);
		draw();
	});
	const out = readout(fig.controls);

	function jFor(): number {
		let Y = 1;
		while (coverSearch(Y + 1, primes).classes) Y++;
		return Y + 1;
	}
	const isPrime = (n: number): boolean => {
		for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
		return n > 1;
	};
	classes = coverSearch(y, primes).classes ?? greedyClasses(y, primes);
	note = 'Initial state: an optimal cover from the exact search.';
	draw();
}
