import { el } from '../../../overview/thumbs/svg';
import { readout, slider, wideHost } from '../../figure';
import { select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { dvirBound, heisenbergAt, type HeisenbergStats } from '../math';
import type { Job, Reply } from '../worker';
import { C, label, num, onceNear } from './common';

const W = 1100, H = 600;
const FF = (n: number): string => '𝔽' + String(n).replace(/\d/g, (c) => '₀₁₂₃₄₅₆₇₈₉'[+c]);
const QS = [2, 3, 4, 5, 7];
type HReply = Extract<Reply, { stats: HeisenbergStats }>;

// Figure 6: the Heisenberg set in F_{q²}³, computed
export function heisenbergFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 6',
		`The Heisenberg set over ${tex`\F_{q^2}`}: as many lines as a Kakeya set, far fewer points`,
		`${tex`H = \{(x, y, z) \in \F_{q^2}^3 : z - \bar z = x\bar y - \bar x y\}`} with ${tex`\bar u = u^q`}, the finite-field copy of ${tex`\{\operatorname{Im} z = \operatorname{Im}(x\bar y)\}`} in ${tex`\C^3`}. Everything is enumerated in a background thread: the points of ${tex`H`}, the lines ${tex`L_{a,b,w} = \{(s,\, w + as,\, s\bar w + b)\}`} with ${tex`a, b`} in the subfield ${tex`\F_q`} (the lines Katz and Zahl write down over ${tex`\C`}), and the lines with ${tex`x`} constant. Left: the ${tex`Q^2 + Q + 1`} directions of ${tex`\F_Q^3`}, ${tex`Q = q^2`}: the square holds ${tex`(1, u, v)`}, ${tex`u`} across and ${tex`v`} down, the strip beneath holds ${tex`(0, 1, v)`} and the last cell ${tex`(0, 0, 1)`}. A cell is lit when ${tex`H`} contains lines in that direction; a Kakeya set would light every cell. Right: the counts, and the ${tex`q + 1`} lines through the chosen <b>point</b>, which always lie in one plane.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'The directions used by the Heisenberg set' }, wideHost(fig.body, 760));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let q = 3, pointIdx = 0;
	const cache = new Map<number, HReply>();
	let worker: Worker | null = null;
	const pointSlider = slider(fig.controls, 'point', { min: 0, max: 1, step: 1, value: 0, format: (v) => `#${v}` }, (v) => {
		pointIdx = v;
		draw();
	});

	function request(nq: number): void {
		if (cache.has(nq)) return draw();
		out.textContent = `Enumerating H over ${FF(nq * nq)} in a background thread…`;
		worker ??= new Worker(new URL('../worker.ts', import.meta.url), { type: 'module' });
		worker.onmessage = (ev: MessageEvent<Reply>) => {
			const r = ev.data as HReply;
			cache.set(r.q, r);
			if (r.q === q) draw();
		};
		worker.postMessage({ type: 'heisenberg', q: nq } satisfies Job);
	}

	function draw(): void {
		const r = cache.get(q);
		g.replaceChildren();
		if (!r) return;
		const s = r.stats, Q = s.Q;
		pointSlider.max = String(r.points.length - 1);
		pointIdx = Math.min(pointIdx, r.points.length - 1);
		// direction grid
		const S = Math.min(36, 400 / Q), X0 = 40, Y0 = 60;
		label(g, X0, 40, `the ${s.allDirections} directions of ${FF(Q)}³; lit: used by H (${s.directions})`, 13, C.text);
		for (let u = 0; u < Q; u++)
			for (let v = 0; v < Q; v++) {
				const c = r.counts[u * Q + v];
				el('rect', { x: X0 + u * S, y: Y0 + v * S, width: S - (S > 4 ? 1 : 0.2), height: S - (S > 4 ? 1 : 0.2), fill: c ? C.green : '#1b1b24' }, g);
			}
		for (let v = 0; v < Q; v++) el('rect', { x: X0 + v * S, y: Y0 + Q * S + 10, width: S - (S > 4 ? 1 : 0.2), height: S, fill: r.counts[Q * Q + v] ? C.green : '#1b1b24' }, g);
		el('rect', { x: X0 + Q * S + 10, y: Y0 + Q * S + 10, width: S, height: S, fill: r.counts[Q * Q + Q] ? C.green : '#1b1b24' }, g);
		label(g, X0, Y0 + Q * S + S + 36, `square: (1, u, v), u across, v down · strip: (0, 1, v) · last cell: (0, 0, 1)`, 11, C.dim);
		label(g, X0, Y0 + Q * S + S + 56, `lit columns: u in the subfield ${FF(q)}, ${q} of ${Q}`, 12, C.muted);

		// counts
		const TX = 540;
		const rows: [string, string, string][] = [
			['points of H', `${s.size}`, `= q⁵; ${FF(Q)}³ has ${Q ** 3}`],
			['lines inside H', `${s.lines}`, `= q⁴ + q³, more than ${s.allDirections}`],
			['every listed line ⊂ H', s.allInside ? 'yes' : 'no', 'checked point by point'],
			['directions used', `${s.directions}`, `= q³ + q², ${s.perDirection[0]}${s.perDirection[1] !== s.perDirection[0] ? '–' + s.perDirection[1] : ''} parallel lines each`],
			['lines through each point', s.linesPerPoint[0] === s.linesPerPoint[1] ? `${s.linesPerPoint[0]}` : s.linesPerPoint.join('–'), `= q + 1; in one plane: ${s.coplanarEverywhere ? 'always' : 'not always'}`],
			['most lines of H in a plane', `${s.maxInPlane}`, `= q + 1; a plane has ${Q * Q + Q} lines`],
			['d₁d₂^q − d₁^q d₂ on them', s.formVanishes ? '0' : '≠ 0', `a form of degree q + 1 = ${q + 1}`],
			[`Kakeya sets in ${FF(Q)}³ have`, `≥ ${dvirBound(Q, 3)}`, `points (Dvir); |H| is ${num(s.size / dvirBound(Q, 3), 3)}× that`],
		];
		label(g, TX, 40, `q = ${q}, Q = q² = ${Q}`, 14, C.text);
		rows.forEach(([a, b, c], i) => {
			const y = 72 + i * 34;
			label(g, TX, y, a, 12, C.muted);
			label(g, TX + 262, y, b, 13, C.gold, { 'text-anchor': 'end' });
			label(g, TX + 274, y, c, 11, C.muted);
		});

		// the chosen point
		const p = r.points[pointIdx], P: [number, number, number] = [p % Q, Math.floor(p / Q) % Q, Math.floor(p / (Q * Q))];
		const at = heisenbergAt(q, P);
		const y0 = 72 + rows.length * 34 + 16;
		label(g, TX, y0, `point (${P.join(', ')}) of H: ${at.dirs.length} lines, all inside H: ${at.inside ? 'yes' : 'no'}`, 12, C.text);
		label(g, TX, y0 + 22, `directions: ${at.dirs.map((d) => `(${d.join(',')})`).join(' ')}`.slice(0, 80), 11, C.muted);
		label(g, TX, y0 + 44, `rank ${at.rank}: they span the plane with normal (${at.normal.join(', ')})`, 12, at.rank === 2 ? C.green : C.red);
		out.textContent = `${FF(Q)} with conjugation u ↦ u^${q}, which fixes the ${q} elements of ${FF(q)}. Points, lines and planes enumerated in ${Math.round(r.ms)} ms in a background thread. Field elements are numbered 0 to ${Q - 1}.`;
	}

	select(fig.controls, 'q', QS.map((v) => `${v} (Q = ${v * v})`), (i) => {
		q = QS[i];
		pointIdx = 0;
		pointSlider.value = '0';
		request(q);
	});
	(fig.controls.querySelector('select') as HTMLSelectElement).value = String(QS.indexOf(q));
	onceNear(fig.root, () => request(q));
}
