import { el, text } from '../../../overview/thumbs/svg';
import { slider } from '../../figure';
import { ink, panel, playback, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { applyPair, d4Weights, diagramAutomorphisms, dnDims, dot, dynkinLabels, FUNDAMENTAL2, invariantPlanes, qexp, trialityMap, type Q, type Rep } from '../math';
import { halfQuatStr } from './util';

const REP_COLOR: Record<Rep, string> = { V: ink.gold, 'S+': ink.green, 'S-': ink.blue };
const REP_NAME: Record<Rep, string> = { V: 'V', 'S+': 'S₊', 'S-': 'S₋' };
const MIX = 0.25; // share of the fixed plane in the projection, so no two weights overlap

// Figure 5: the D₄ diagram and its 3-fold symmetry, acting on the 24 weights
// of V, S₊, S₋ (the 24-cell). The symmetry is the linear map T found from the
// simple roots; it is a simple rotation by 120°, i.e. v ↦ q_L v q̄_R with
// Hurwitz units q_L, q_R, and the animation follows (e^{sπ/3 n}, e^{sπ/3 m}).
export function d4Figure(host: HTMLElement): void {
	const tri = trialityMap();
	const fig = studyFigure(
		host,
		'Figure 5',
		'The D₄ diagram turns, and the three 8-dimensional representations trade places',
		`Left: the Dynkin diagram of ${tex`\mathfrak{so}(8)`}. Simple roots ${tex`\alpha_1 = e_1 - e_2`}, ${tex`\alpha_2 = e_2 - e_3`} (centre), ${tex`\alpha_3 = e_3 - e_4`}, ${tex`\alpha_4 = e_3 + e_4`}; the three outer nodes belong to the vector representation ${tex`V`} and the half-spinors ${tex`S_-`}, ${tex`S_+`}. Right: their weights in ${tex`\mathbb{R}^4`}, 8 each. ${tex`V`} has ${tex`\pm e_i`}, and ${tex`S_\pm`} have ${tex`(\pm\frac12, \pm\frac12, \pm\frac12, \pm\frac12)`} with an even or odd number of minus signs. All 24 have length 1: they are the vertices of the 24-cell of Figure 2. The page solves for the linear map ${tex`T`} with ${tex`\alpha_1 \mapsto \alpha_4 \mapsto \alpha_3 \mapsto \alpha_1`} and checks exactly that it is orthogonal, has order 3, preserves the 24 roots ${tex`\pm e_i \pm e_j`}, and maps the weights of ${tex`V`} onto those of ${tex`S_+`}, ${tex`S_+`} onto ${tex`S_-`}, and ${tex`S_-`} onto ${tex`V`}. It fixes a plane and turns the orthogonal plane by 120°. So by Figure 3 it is a pair of quaternions, ${tex`T(v) = q_L v \bar q_R`}, and the pair is computed below. Drag ${tex`s`}: each weight keeps its colour while it moves along ${tex`(e^{s\pi/3\,\mathbf n}, e^{s\pi/3\,\mathbf m})`}, and the hollow rings mark where each set of weights sits. The projection is onto the turning plane, with a quarter of the fixed plane mixed in so that no two weights overlap. That is why the picture is not quite 3-fold symmetric.`,
	);
	fig.body.classList.add('study-grid');
	const left = panel(fig.body, 'D₄ and its symmetry');
	const right = panel(fig.body, 'The 24 weights of V, S₊, S₋');
	const dyn = el('svg', { viewBox: '0 0 420 300', role: 'img', 'aria-label': 'D4 Dynkin diagram' }, left);
	const wsvg = el('svg', { viewBox: '0 0 440 380', role: 'img', 'aria-label': 'weights of the three 8-dimensional representations' }, right);
	const table = document.createElement('div');
	table.className = 'spin-dn';
	left.appendChild(table);
	const out = document.createElement('div');
	out.className = 'spin-readout';
	right.appendChild(out);

	// Dimensions and diagram symmetries in the D_n family
	const rows = [3, 4, 5, 6, 7].map((n) => {
		const d = dnDims(n);
		const aut = diagramAutomorphisms(n);
		return `<tr class="${n === 4 ? 'on' : ''}"><td>D<sub>${n}</sub> = so(${2 * n})</td><td>${d.vector}</td><td>${d.halfSpinor}</td><td>${aut}</td></tr>`;
	});
	table.innerHTML = `<table><thead><tr><th></th><th>dim V</th><th>dim S<sub>±</sub></th><th>symmetries</th></tr></thead><tbody>${rows.join('')}</tbody></table><p class="m">Symmetries counted by checking all permutations of the nodes. Only for n = 4 are the three outer representations the same size, so only there can a symmetry move V.</p>`;

	// --- Dynkin diagram ---
	const C = [210, 150], RD = 95;
	const slotAngle: Record<string, number> = { a1: 90, a4: -30, a3: 210 };
	const slotRep: Record<string, Rep> = { a1: 'V', a4: 'S+', a3: 'S-' };
	for (const k of Object.keys(slotAngle)) {
		const a = (slotAngle[k] * Math.PI) / 180;
		el('circle', { cx: C[0] + RD * Math.cos(a), cy: C[1] - RD * Math.sin(a), r: 26, fill: 'none', stroke: REP_COLOR[slotRep[k]], 'stroke-dasharray': '3 3', 'stroke-opacity': 0.7 }, dyn);
		const lr = RD + 46;
		text(dyn, C[0] + lr * Math.cos(a), C[1] - lr * Math.sin(a) + 5, REP_NAME[slotRep[k]], { 'font-size': 15, 'text-anchor': 'middle', fill: REP_COLOR[slotRep[k]] });
	}
	const dynG = el('g', {}, dyn);

	// --- weights ---
	const W = d4Weights();
	const base = W.map((w) => w.v2.map((x) => x / 2) as Q);
	const nL = tri.qL.slice(1).map((x) => x / Math.hypot(...tri.qL.slice(1)));
	const nR = tri.qR.slice(1).map((x) => x / Math.hypot(...tri.qR.slice(1)));
	const planes = invariantPlanes(nL, nR);
	const [p1, p2] = planes.sum, [f1, f2] = planes.diff;
	const WC = [220, 185], WS = 150;
	const proj = (v: number[]): [number, number] => [WC[0] + WS * (dot(v, p1) + MIX * dot(v, f1)), WC[1] - WS * (dot(v, p2) + MIX * dot(v, f2))];
	const edges: [number, number][] = [];
	for (let a = 0; a < 24; a++) for (let b = a + 1; b < 24; b++) if (Math.abs(dot(base[a], base[b]) - 0.5) < 1e-9) edges.push([a, b]);
	const slots = el('g', {}, wsvg);
	base.forEach((v, i) => {
		const [x, y] = proj(v);
		el('circle', { cx: x, cy: y, r: 9, fill: 'none', stroke: REP_COLOR[W[i].rep], 'stroke-width': 1.5, 'stroke-opacity': 0.55 }, slots);
	});
	const edgeG = el('g', {}, wsvg);
	const dotG = el('g', {}, wsvg);
	const sLabel = text(wsvg, 12, 22, '', { 'font-size': 13, fill: ink.text });
	const dots = base.map((_, i) => {
		const c = el('circle', { r: 5.5, fill: REP_COLOR[W[i].rep] }, dotG);
		const t = el('title', {}, c);
		t.textContent = `${REP_NAME[W[i].rep]}: (${W[i].v2.map((x) => (x % 2 ? `${x < 0 ? '−' : ''}½` : String(x / 2).replace('-', '−'))).join(', ')}), Dynkin labels [${dynkinLabels(W[i].v2).join(', ')}]`;
		return c;
	});

	// Position of weight v at parameter s ∈ [0, 3]: T^⌊s⌋ then a partial step
	const at = (v: Q, s: number): Q => {
		let w = v;
		const k = Math.min(2, Math.floor(s));
		for (let j = 0; j < k; j++) w = applyPair(tri.qL, tri.qR, w);
		const f = s - k;
		return applyPair(qexp((f * Math.PI) / 3, nL), qexp((f * Math.PI) / 3, nR), w);
	};

	let s = 0;
	function draw(): void {
		// diagram: outer nodes turn clockwise by 120° s, carrying α-labels and colours
		dynG.replaceChildren();
		const nodes: [string, string, Rep][] = [['a1', 'α₁', 'V'], ['a4', 'α₄', 'S+'], ['a3', 'α₃', 'S-']];
		for (const [k, name, rep] of nodes) {
			const a = ((slotAngle[k] - 120 * s) * Math.PI) / 180;
			const x = C[0] + RD * Math.cos(a), y = C[1] - RD * Math.sin(a);
			el('line', { x1: C[0], y1: C[1], x2: x, y2: y, stroke: '#7a7a8c', 'stroke-width': 3 }, dynG);
			el('circle', { cx: x, cy: y, r: 17, fill: '#16161f', stroke: REP_COLOR[rep], 'stroke-width': 3 }, dynG);
			text(dynG, x, y + 5, name, { 'font-size': 14, 'text-anchor': 'middle', fill: ink.text });
		}
		el('circle', { cx: C[0], cy: C[1], r: 17, fill: '#16161f', stroke: ink.muted, 'stroke-width': 3 }, dynG);
		text(dynG, C[0], C[1] + 5, 'α₂', { 'font-size': 14, 'text-anchor': 'middle', fill: ink.text });
		text(dynG, 12, 22, `s = ${s.toFixed(2)}: turned ${(120 * s).toFixed(0)}°`, { 'font-size': 13, fill: ink.text });
		// weights
		const pos = base.map((v) => proj(at(v, s)));
		edgeG.replaceChildren();
		let d = '';
		for (const [a, b] of edges) d += `M${pos[a][0].toFixed(1)} ${pos[a][1].toFixed(1)}L${pos[b][0].toFixed(1)} ${pos[b][1].toFixed(1)}`;
		el('path', { d, stroke: '#3a3a4c', 'stroke-width': 0.8, fill: 'none' }, edgeG);
		dots.forEach((c, i) => {
			c.setAttribute('cx', pos[i][0].toFixed(1));
			c.setAttribute('cy', pos[i][1].toFixed(1));
		});
		const k = Math.round(s);
		const cyc: Rep[] = ['V', 'S+', 'S-'];
		sLabel.textContent = Math.abs(s - k) < 0.02 && k > 0 && k < 3
			? `Tᵏ, k = ${k}: gold V-weights now sit on the ${REP_NAME[cyc[k % 3]]} rings`
			: Math.abs(s - k) < 0.02
				? 'every weight on a ring of its own colour'
				: 'between: a simple rotation of ℝ⁴';
	}

	const sIn = slider(fig.controls, 's', { min: 0, max: 3, step: 0.01, value: 0, format: (v) => v.toFixed(2) }, (v) => {
		s = v;
		draw();
	});
	playback(fig.controls, fig.root, (dt) => {
		s = (s + dt * 0.35) % 3;
		sIn.value = String(s);
		sIn.nextElementSibling!.textContent = s.toFixed(2);
		draw();
	});
	const T2s = tri.T2.map((r) => `[${r.map((x) => (x < 0 ? '−1' : ' 1')).join(' ')}]`).join(' ');
	const hw = FUNDAMENTAL2.map((w) => `(${w.map((x) => (x % 2 ? `${x < 0 ? '−' : ''}½` : String(x / 2).replace('-', '−'))).join(', ')})`);
	out.innerHTML = `
		<p>T = ½ · ${T2s}</p>
		<p>exact checks: TTᵀ = 1 <b class="${tri.orthogonal ? 'ok' : 'bad'}">${tri.orthogonal ? '✓' : '✗'}</b>, T³ = 1 and T ≠ 1 <b class="${tri.order3 ? 'ok' : 'bad'}">${tri.order3 ? '✓' : '✗'}</b>, det T = ${tri.det}, the 24 roots preserved <b class="${tri.rootsPreserved ? 'ok' : 'bad'}">${tri.rootsPreserved ? '✓' : '✗'}</b></p>
		<p>T sends V → ${REP_NAME[tri.repMap.V]}, S₊ → ${REP_NAME[tri.repMap['S+']]}, S₋ → ${REP_NAME[tri.repMap['S-']]}</p>
		<p>highest weights: V ${hw[0]}, S₋ ${hw[2]}, S₊ ${hw[3]}; the adjoint, at the centre node, ${hw[1]}</p>
		<p>factored as in Figure 3: T(v) = q<sub>L</sub> v q̄<sub>R</sub> with q<sub>L</sub> = ${halfQuatStr(tri.qL)}, q<sub>R</sub> = ${halfQuatStr(tri.qR)}, two Hurwitz units of order 6. Angles θ<sub>L</sub> ± θ<sub>R</sub> = ${((tri.angles[0] * 180) / Math.PI).toFixed(0)}°, ${Math.abs((tri.angles[1] * 180) / Math.PI).toFixed(0)}°.</p>`;
	draw();
}
