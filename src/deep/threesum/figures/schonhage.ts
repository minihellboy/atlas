import { el } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { button, readout, slider } from '../../figure';
import { chart, ink, label, panel, playback, studyFigure } from '../../study';
import { schonhage } from '../math';

export function schonhageFigure(host: HTMLElement): void {
	const fig = studyFigure(host, 'Proof lab A', 'Ten products, and the errors that must disappear',
		`Lemma 6, evaluated with integer inputs. Choose an outer entry: it depends on one bilinear product, but that product includes unwanted mixed terms. The tenth product cancels the outer terms in the sum; the row and column zero-sum conditions cancel the mixed terms. The remaining inner product is exact. The parameter ${tex`t`} tracks polynomial coefficients; this is a finite algebra experiment, not the paper’s full recursive algorithm.`);
	fig.body.classList.add('study-grid');
	const left = panel(fig.body, 'Select a wanted outer output');
	const values = document.createElement('p');
	values.className = 'study-note'; left.appendChild(values);
	const cells = document.createElement('div'); cells.className = 'study-cells'; left.appendChild(cells);
	const right = panel(fig.body, 'An exact cancellation across ten terms');
	const svg = chart(right, 'Signed contributions of the nine products and their correction', 280);
	const note = document.createElement('p'); note.className = 'study-note'; left.appendChild(note);
	let selected = 0, t = 1, seed = 0;
	const out = readout(fig.controls);
	const cellButtons = Array.from({ length: 9 }, (_, k) => button(cells, '', () => { selected = k; draw(); }));
	const inputs = (): number[][] => seed % 2 === 0 ? [[2, -1, 3], [1, 4, -2], [1, 2, -1, 3], [2, -1, 4, 1]] : [[1, 3, -2], [-2, 1, 2], [2, -1, 3, 1], [-1, 2, 1, 3]];
	function draw(): void {
		const [x, y, p, q] = inputs();
		const s = schonhage(x, y, p, q, t);
		values.textContent = `x = (${x}); y = (${y}); p = (${p}); q = (${q})`;
		cellButtons.forEach((b, k) => {
			b.textContent = `z${Math.floor(k / 3) + 1}${k % 3 + 1}: target ${s.target[k]}`;
			b.setAttribute('aria-pressed', String(k === selected));
		});
		note.innerHTML = `Chosen coefficient: <b>${s.target[selected]}</b> + t · (${s.cross[selected]}) + t² · (${s.quadratic[selected]}).<br>At t = ${t.toFixed(2)}, the raw product is <b>${s.products[selected].toFixed(2)}</b>. The desired outer value is its constant coefficient.`;
		svg.replaceChildren();
		const contributions = [...s.products, s.correction];
		const scale = 90 / Math.max(1, ...contributions.map(Math.abs));
		el('line', { x1: 18, x2: 485, y1: 140, y2: 140, stroke: ink.line }, svg);
		contributions.forEach((v, k) => {
			const cx = 23 + k * 47, height = Math.abs(v) * scale;
			el('rect', { x: cx, y: v >= 0 ? 140 - height : 140, width: 29, height, rx: 2, fill: k === 9 ? ink.red : k === selected ? ink.green : ink.blue }, svg);
			label(svg, cx, 252, k === 9 ? 'P₀' : `P${Math.floor(k / 3) + 1}${k % 3 + 1}`, ink.muted, 10);
		});
		label(svg, 18, 24, `Σ Pᵢⱼ + P₀ = ${s.recovered.toFixed(3)}`, ink.green, 14);
		label(svg, 18, 274, `= t² ⟨p,q⟩ = t² × ${s.inner}`, ink.text, 12);
		out.textContent = `mixed-term sum = ${s.cross.reduce((a, b) => a + b, 0)} · cancellation residual = ${(s.recovered - s.expected).toExponential(1)} · selected outer output uses 1 product; inner output uses all 10`;
		svg.setAttribute('aria-label', out.textContent);
	}
	const range = slider(fig.controls, 'Coefficient parameter t', { min: 0, max: 1, step: 0.01, value: t }, (v) => { t = v; draw(); });
	button(fig.controls, 'Change integer inputs', () => { seed++; draw(); });
	playback(fig.controls, fig.root, (dt) => { t = (t + dt * 0.2) % 1; range.value = String(t); range.dispatchEvent(new Event('input')); });
	fig.controls.appendChild(out);
	draw();
}
