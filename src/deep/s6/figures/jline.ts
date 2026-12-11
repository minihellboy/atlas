import { el, text } from '../../../overview/thumbs/svg';
import { button, readout, slider } from '../../figure';
import { ink, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { DISCRIMINANT, J, show, singularFibres, tauOf } from '../surface';

const MONODROMY: Record<string, string> = { 'IV*': '3', III: '4', 'I₁': '∞' };

// Figure 10: the elliptic surface S. The shape τ of the fibre over a real t,
// from j(τ) = 1728t, on the boundary of the modular fundamental domain; the
// period lattice ℤ + ℤτ; and the three singular fibres read off (a, b, Δ).
export function jlineFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 10',
		'The fibres of S: one elliptic curve of every shape, and three exceptions',
		`The fibre over ${tex`t`} is the elliptic curve with ${tex`j = 1728\,t`}, so it is ${tex`\mathbb{C}/(\Z + \Z\tau)`} for the ${tex`\tau`} shown on the left. For real ${tex`t`} this ${tex`\tau`} runs along the boundary of the modular fundamental domain. At ${tex`t = 0`} the lattice is hexagonal and has a symmetry of order 3 beyond ${tex`\pm 1`}; at ${tex`t = 1`} it is square, with a symmetry of order 4; as ${tex`t \to \infty`} one period grows without bound and the curve pinches to a node. These are the three points where the surface is singular, and the table computes the fibre types from the vanishing orders of ${tex`a, b`} and ${tex`\Delta`} (Tate's algorithm). The Euler numbers add to 12, as they must on a rational elliptic surface.`,
	);
	const grid = document.createElement('div');
	grid.className = 's6-two';
	fig.body.appendChild(grid);
	const left = el('svg', { viewBox: '0 0 520 360', role: 'img', 'aria-label': 'The modular fundamental domain and the period lattice' }, grid);
	const right = document.createElement('div');
	right.className = 'study-table s6-data';
	grid.appendChild(right);

	const fibres = singularFibres();
	right.innerHTML = `<table><thead><tr><th>t</th><th>ord a</th><th>ord b</th><th>ord Δ</th><th>type</th><th>Euler no.</th><th>monodromy</th></tr></thead><tbody>${fibres
		.map((f) => `<tr><th>${f.at}</th><td>${f.orders[0]}</td><td>${f.orders[1]}</td><td>${f.orders[2]}</td><td class="win">${f.type}</td><td>${f.euler}</td><td>order ${MONODROMY[f.type]}</td></tr>`)
		.join('')}<tr><th>sum</th><td></td><td></td><td></td><td></td><td class="ok">${fibres.reduce((s, f) => s + f.euler, 0)}</td><td></td></tr></tbody></table>
		<p class="s6-note">Computed from the equation: Δ = −16(4a³ + 27b²) = ${show(DISCRIMINANT)} = 1728·t⁸(t − 1)³, and j = 1728·4a³/(4a³ + 27b²) = ${show(J.n)}${J.d.length > 1 ? ` / (${show(J.d)})` : ''}.</p>`;

	// Left: fundamental domain (x ∈ [−0.75, 0.75], y ∈ [0, 2.1]) and lattice
	const dom = el('g', {}, left), lat = el('g', {}, left);
	const DX = 130, DY = 330, DS = 140;
	const px = (x: number, y: number): [number, number] => [DX + DS * x, DY - DS * y];
	const arc: string[] = [];
	for (let k = 0; k <= 40; k++) {
		const a = (2 * Math.PI) / 3 - (k / 40) * (Math.PI / 3);
		arc.push(px(Math.cos(a), Math.sin(a)).map((v) => v.toFixed(1)).join(','));
	}
	el('path', { d: `M${px(-0.5, 2.2).join(',')}L${arc.join('L')}L${px(0.5, 2.2).join(',')}`, fill: '#15151f', stroke: '#3a3a4a', 'stroke-width': 1.4 }, dom);
	el('line', { x1: px(-0.8, 0)[0], y1: DY, x2: px(0.8, 0)[0], y2: DY, stroke: '#3a3a4a' }, dom);
	for (const [x, y, label, dx] of [[0.5, Math.sqrt(3) / 2, 't = 0', 10], [0, 1, 't = 1', -44]] as [number, number, string, number][]) {
		const [X, Y] = px(x, y);
		el('circle', { cx: X, cy: Y, r: 3, fill: ink.muted }, dom);
		text(dom, X + dx, Y + 16, label, { 'font-size': 12, fill: ink.muted });
	}
	text(dom, px(0, 2.05)[0], px(0, 2.05)[1], 't → ∞', { 'font-size': 12, fill: ink.muted, 'text-anchor': 'middle' });
	text(dom, 20, 22, 'τ in the upper half-plane', { 'font-size': 13, fill: ink.text });
	text(lat, 300, 22, 'the lattice ℤ + ℤτ', { 'font-size': 13, fill: ink.text });
	const dot = el('circle', { r: 6, fill: ink.gold }, dom);
	const cells = el('g', {}, lat);
	const out = readout(fig.controls);

	function draw(t: number): void {
		const tau = tauOf(t);
		const [X, Y] = px(tau[0], Math.min(tau[1], 2.15));
		dot.setAttribute('cx', X.toFixed(1));
		dot.setAttribute('cy', Y.toFixed(1));
		cells.replaceChildren();
		const LX = 400, LY = 200, LS = 46 / Math.max(1, tau[1] / 1.4);
		const P = (m: number, n: number): [number, number] => [LX + LS * (m + n * tau[0]), LY - LS * n * tau[1]];
		el('clipPath', { id: 's6-jline-clip' }, cells).appendChild(el('rect', { x: 290, y: 36, width: 220, height: 310 }));
		const g = el('g', { 'clip-path': 'url(#s6-jline-clip)' }, cells);
		const [o, a, b, c] = [P(0, 0), P(1, 0), P(1, 1), P(0, 1)];
		el('path', { d: `M${o}L${a}L${b}L${c}Z`, fill: 'rgba(242,193,78,0.14)', stroke: ink.gold, 'stroke-width': 1.4 }, g);
		for (let m = -8; m <= 8; m++) for (let n = -8; n <= 8; n++) {
			const [x, y] = P(m, n);
			if (x < 285 || x > 515 || y < 30 || y > 350) continue;
			el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: m === 0 && n === 0 ? 4 : 2.6, fill: m === 0 && n === 0 ? ink.text : ink.blue }, g);
		}
		const sym = Math.abs(t) < 1e-9 ? 'hexagonal: automorphisms of order 6, monodromy of order 3' : Math.abs(t - 1) < 1e-9 ? 'square: automorphisms of order 4, monodromy of order 4' : 'no extra symmetry: automorphisms ±1 only';
		out.textContent = `t = ${t.toFixed(2)}   j = ${(1728 * t).toFixed(0)}   τ = ${tau[0].toFixed(4)} + ${tau[1].toFixed(4)} i   ·   ${sym}`;
	}
	const input = slider(fig.controls, 't', { min: -2, max: 6, step: 0.01, value: 0.5, format: (v) => v.toFixed(2) }, draw);
	const jump = (t: number): void => {
		input.value = String(t);
		input.dispatchEvent(new Event('input'));
	};
	button(fig.controls, 't = 0', () => jump(0));
	button(fig.controls, 't = 1', () => jump(1));
	draw(0.5);
}
