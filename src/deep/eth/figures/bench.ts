import { el } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer } from '../../figure';
import type { Result } from '../sat';
import type { Job, Reply, SolverId } from '../worker';
import { C, label, ms, num, serif } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 420;
const countText = (n: number | bigint): string => n < 1e7 ? n.toLocaleString('en-US') : `≈ ${Number(n).toExponential(3)}`;

const SOLVERS: { id: SolverId; name: string; kind: string; unit: string; color: string }[] = [
	{ id: 'brute', name: 'Brute force', kind: 'deterministic · complete · counts', unit: 'assignments', color: C.muted },
	{ id: 'dpll', name: 'DPLL + unit propagation', kind: 'deterministic · complete · decides', unit: 'decisions', color: C.blue },
	{ id: 'count', name: '#SAT: components + cache', kind: 'deterministic · complete · counts', unit: 'decisions', color: C.green },
	{ id: 'schoening', name: 'Schöning random walk', kind: 'randomized · one-sided · decides', unit: 'flips', color: C.accent },
	{ id: 'ppz', name: 'PPZ random order', kind: 'randomized · one-sided · decides', unit: 'trials', color: C.violet },
];

export function benchFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 1',
		'A SAT bench: five real solvers on the same random formula',
		`Every run generates a uniformly random ${tex`k`}-CNF (${tex`m = \alpha n`} clauses, ${tex`k`} distinct variables each) and runs five solvers on it in a Web Worker. Work is counted in each solver's own unit, so bar lengths compare growth, not speed. Witnesses are checked against the formula; the two counters must agree exactly. The component counter uses BigInt; large table entries are abbreviated, with the exact integer shown below. The randomized solvers can only ever say "satisfiable": on an unsatisfiable formula they exhaust their budget and give up. ETH concerns worst-case complexity (with deterministic and randomized variants); the new constructions are deterministic. Brute force is skipped above ${tex`n = 24`}.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const g = el('g', {}, svg);

	let n = 20, alpha = 4.27, k = 3, seed = 1;
	let worker: Worker | null = null;
	let timer = 0;

	const head = label(g, 24, 30, '', 15, C.text, serif);
	const sub = label(g, 24, 50, '', 11, C.dim);
	const formula = label(g, 24, 72, '', 11, C.muted);
	const cols = { name: 24, work: 330, bar: 470, time: 790, verdict: 880 };
	label(g, cols.name, 104, 'SOLVER', 10, C.dim);
	label(g, cols.work, 104, 'WORK', 10, C.dim);
	label(g, cols.bar, 104, 'log₁₀ work (0 – 8)', 10, C.dim);
	label(g, cols.time, 104, 'TIME', 10, C.dim);
	label(g, cols.verdict, 104, 'RESULT', 10, C.dim);
	const BAR = 300;
	for (let d = 0; d <= 8; d += 2) {
		el('line', { x1: cols.bar + (d / 8) * BAR, x2: cols.bar + (d / 8) * BAR, y1: 112, y2: 112 + SOLVERS.length * 50, stroke: C.grid }, g);
		label(g, cols.bar + (d / 8) * BAR, 112 + SOLVERS.length * 50 + 14, `10${['⁰', '', '²', '', '⁴', '', '⁶', '', '⁸'][d]}`, 9, C.dim, { 'text-anchor': 'middle' });
	}
	const rows = SOLVERS.map((s, i) => {
		const y = 132 + i * 50;
		label(g, cols.name, y, s.name, 13, s.color, serif);
		label(g, cols.name, y + 16, s.kind, 10, C.dim);
		const work = label(g, cols.work, y + 6, '', 12, C.text);
		const unit = label(g, cols.work, y + 20, s.unit, 9, C.dim);
		const bar = el('rect', { x: cols.bar, y: y - 6, height: 16, width: 0, rx: 2, fill: s.color, 'fill-opacity': 0.8 }, g);
		const time = label(g, cols.time, y + 6, '', 12, C.text);
		const verdict = label(g, cols.verdict, y + 6, '', 12, C.text);
		return { work, unit, bar, time, verdict };
	});
	const agree = label(g, 24, H - 18, '', 12, C.muted);
	const exact = document.createElement('p'); exact.className = 'eth-exact-count'; exact.setAttribute('aria-live', 'polite'); fig.body.append(exact);

	const results = new Map<SolverId, { result: Result; verified: boolean | null; skipped?: string }>();

	function verdictText(id: SolverId): [string, string] {
		const r = results.get(id);
		if (!r) return ['running…', C.dim];
		if (r.skipped) return ['skipped (n > 24)', C.dim];
		const res = r.result;
		if (res.gaveUp) return [`gave up (budget)`, C.red];
		const tick = r.verified === true ? ' ✓ witness checked' : r.verified === false ? ' ✗ bad witness' : '';
		if (res.count !== undefined) return [`#SAT = ${countText(res.count)}${res.count ? '' : ' · UNSAT'}`, res.count ? C.green : C.text];
		return [res.sat ? `SAT${tick}` : 'UNSAT', res.sat ? C.green : C.text];
	}

	function render(): void {
		SOLVERS.forEach((s, i) => {
			const r = results.get(s.id), row = rows[i];
			const [v, color] = verdictText(s.id);
			row.verdict.textContent = v;
			row.verdict.setAttribute('fill', color);
			if (!r || r.skipped) {
				row.work.textContent = r?.skipped ? `2^${n} = ${num(2 ** n)}` : '';
				row.bar.setAttribute('width', '0');
				row.time.textContent = '';
				return;
			}
			row.work.textContent = num(r.result.nodes);
			row.bar.setAttribute('width', String((Math.min(8, Math.log10(Math.max(1, r.result.nodes))) / 8) * BAR));
			row.time.textContent = ms(r.result.ms);
		});
		// Cross-checks between solvers
		const b = results.get('brute'), c = results.get('count'), d = results.get('dpll');
		exact.textContent = c?.result.count !== undefined ? `Exact integer model count: ${c.result.count.toLocaleString('en-US')}` : 'Exact integer model count: pending';
		const parts: string[] = [];
		let ok = true;
		if (c && !c.result.gaveUp && d && !d.result.gaveUp) {
			const same = (c.result.count! > 0) === d.result.sat;
			ok &&= same;
			parts.push(`DPLL ${d.result.sat ? 'SAT' : 'UNSAT'} vs counter ${countText(c.result.count!)}: ${same ? 'consistent' : 'MISMATCH'}`);
		}
		if (b && !b.skipped && c && !c.result.gaveUp) {
			const same = BigInt(b.result.count!) === BigInt(c.result.count!);
			ok &&= same;
			parts.push(`brute-force count ${countText(b.result.count!)} = component count ${countText(c.result.count!)}: ${same ? 'exact agreement' : 'MISMATCH'}`);
		}
		for (const id of ['schoening', 'ppz'] as SolverId[]) {
			const r = results.get(id);
			if (r && r.result.sat && d && d.result.sat === false) {
				ok = false;
				parts.push(`${id} found a model of an UNSAT formula`);
			}
		}
		agree.textContent = parts.length ? `Checks · ${parts.join(' · ')}` : 'Checks · waiting for the complete solvers';
		agree.setAttribute('fill', parts.length ? (ok ? C.green : C.red) : C.dim);
	}

	function run(): void {
		worker?.terminate();
		results.clear();
		const m = Math.round(alpha * n);
		head.textContent = `Random ${k}-CNF · n = ${n} variables · m = ${m} clauses · α = ${alpha.toFixed(2)} · seed ${seed}`;
		sub.textContent = `2ⁿ = ${num(2 ** n)} assignments · solvers run one after another in a Web Worker`;
		formula.textContent = '';
		render();
		worker = new Worker(new URL('../worker.ts', import.meta.url), { type: 'module' });
		worker.onmessage = (e: MessageEvent<Reply>) => {
			const msg = e.data;
			if (msg.type === 'instance') {
				const lit = (l: number): string => `${l < 0 ? '¬' : ''}x${Math.abs(l)}`;
				formula.textContent = msg.clauses.slice(0, 5).map((c) => `(${c.map(lit).join(' ∨ ')})`).join(' ∧ ') + ` ∧ … (${msg.m - 5} more)`;
			} else if (msg.type === 'result') {
				results.set(msg.solver, { result: msg.result, verified: msg.verified, skipped: msg.skipped });
				render();
			} else if (msg.type === 'done') {
				worker?.terminate();
				worker = null;
			}
		};
		worker.postMessage({ type: 'bench', n, k, alpha, seed } satisfies Job);
	}
	const schedule = (): void => {
		clearTimeout(timer);
		timer = window.setTimeout(run, 250);
	};

	slider(fig.controls, 'n', { min: 8, max: 100, step: 1, value: n }, (v) => {
		n = v;
		schedule();
	});
	slider(fig.controls, 'α = m/n', { min: 1, max: 8, step: 0.01, value: alpha, format: (v) => v.toFixed(2) }, (v) => {
		alpha = v;
		schedule();
	});
	const kBtns = [3, 4].map((kk) =>
		button(fig.controls, `${kk}-SAT`, () => {
			k = kk;
			kBtns.forEach((b, i) => b.classList.toggle('on', [3, 4][i] === k));
			schedule();
		}),
	);
	kBtns[0].classList.add('on');
	button(fig.controls, 'New formula', () => {
		seed++;
		run();
	});
	spacer(fig.controls);
	const note = readout(fig.controls);
	note.textContent = 'α ≈ 4.27 is the hard region for 3-SAT';

	// Start once the figure scrolls into view
	const io = new IntersectionObserver(([e]) => {
		if (e.isIntersecting) {
			io.disconnect();
			run();
		}
	});
	io.observe(fig.root);
}
