import { el, text } from '../../../overview/thumbs/svg';
import { button, readout } from '../../figure';
import { ink, panel, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { chromatic, diameterGraph, ecart, enearest, enorm, latticeDisk, palCover, reuleaux, type EPoint } from '../math';

const W = 520, H = 440, S = 17; // viewBox and pixels per lattice unit
const CX = W / 2, CY = H / 2;
const PIECE = [ink.gold, ink.green, ink.blue, ink.red, '#c58af2', '#f29ac5'];

// Centre a lattice set in the view by a lattice translation (keeps it exact)
function centred(pts: EPoint[]): EPoint[] {
	if (!pts.length) return pts;
	let sx = 0, sy = 0;
	for (const p of pts) {
		const [x, y] = ecart(p);
		sx += x;
		sy += y;
	}
	const [a, b] = enearest(sx / pts.length, sy / pts.length);
	return pts.map(([x, y]) => [x - a, y - b] as EPoint);
}

const PRESETS: [string, () => EPoint[]][] = [
	['Reuleaux triangle', () => reuleaux(13)],
	['equilateral triangle', () => [[0, 0], [12, 0], [12, 12]]],
	['regular hexagon', () => [[6, 0], [6, 6], [0, 6], [-6, 0], [-6, -6], [0, -6]]],
	['lattice disk', () => latticeDisk(43)],
	['random 16 points', () => {
		const s = new Map<string, EPoint>();
		while (s.size < 16) {
			const p: EPoint = [Math.floor(Math.random() * 15) - 7, Math.floor(Math.random() * 15) - 7];
			s.set(p.join(), p);
		}
		return [...s.values()];
	}],
];

// Figure 1: draw a planar set on the triangular lattice, where every squared
// distance a² − ab + b² is an integer, and cut it into pieces of smaller
// diameter, either by colouring its diameter graph or with Pál's hexagon
export function planeFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'Cutting a planar set into three pieces of smaller diameter',
		`Click lattice points to add or remove them. The points sit on the triangular lattice ${tex`\{a + b\omega\}`}, ${tex`\omega = e^{2\pi i/3}`}, so every squared distance ${tex`a^2 - ab + b^2`} is an integer and the diameter is computed exactly. Red segments join the pairs at distance exactly ${tex`D`}: the <b>diameter graph</b>. A piece has smaller diameter exactly when it contains no red segment, so for a finite set the least number of pieces is the chromatic number of this graph. In the plane it is at most 3 (the equilateral triangle needs all 3, the hexagon only 2). <b>Pál's hexagon</b> shows why 3 always suffice, for any set: a set of diameter ${tex`D`} fits in a regular hexagon of width ${tex`D`}, and three cuts from its centre leave pieces of diameter ${tex`\tfrac{\sqrt3}{2}D`}.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid borsuk-plane';
	fig.body.appendChild(grid);
	const left = document.createElement('div');
	grid.appendChild(left);
	const right = panel(grid, 'Pieces');
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Planar point set on a triangular lattice' }, left);
	const table = document.createElement('div');
	table.className = 'borsuk-pieces';
	right.appendChild(table);
	const note = document.createElement('p');
	note.className = 'study-note';
	right.appendChild(note);

	const toScreen = (p: EPoint): [number, number] => {
		const [x, y] = ecart(p);
		return [CX + S * x, CY - S * y];
	};
	// Faint lattice
	const lattice = el('g', {}, svg);
	for (let a = -22; a <= 22; a++)
		for (let b = -16; b <= 16; b++) {
			const [x, y] = toScreen([a, b]);
			if (x < 8 || x > W - 8 || y < 8 || y > H - 8) continue;
			el('circle', { cx: x, cy: y, r: 1.3, fill: '#34344a' }, lattice);
		}
	const overlay = el('g', {}, svg);
	const dots = el('g', {}, svg);
	const lines = el('g', {}, svg);
	const label = text(svg, 12, 22, '', { 'font-size': 14, fill: ink.muted });

	let pts: EPoint[] = centred(PRESETS[0][1]());
	let mode = 0; // 0 colouring, 1 Pál

	function paint(): void {
		overlay.replaceChildren();
		lines.replaceChildren();
		dots.replaceChildren();
		const dg = diameterGraph(pts);
		const D = Math.sqrt(dg.d2);
		let piece: number[];
		let k = 0;
		if (mode === 0) {
			const c = chromatic(pts.length, dg.edges);
			piece = c.colour;
			k = c.chi;
		} else {
			const cover = palCover(pts.map(ecart), D);
			piece = cover ? cover.piece : pts.map(() => 0);
			k = cover ? 3 : 1;
			if (cover) {
				const sc = (q: [number, number]): string => `${(CX + S * q[0]).toFixed(1)},${(CY - S * q[1]).toFixed(1)}`;
				el('polygon', { points: cover.hexagon.map(sc).join(' '), fill: 'rgba(111,179,242,0.06)', stroke: ink.blue, 'stroke-width': 1.5 }, overlay);
				const c0 = sc(cover.center);
				for (const m of cover.cuts) el('polyline', { points: `${c0} ${sc(m)}`, stroke: ink.blue, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, overlay);
			}
		}
		for (const [i, j] of dg.edges) {
			const [x1, y1] = toScreen(pts[i]), [x2, y2] = toScreen(pts[j]);
			el('line', { x1, y1, x2, y2, stroke: ink.red, 'stroke-width': 1.6, 'stroke-opacity': 0.85, 'pointer-events': 'none' }, lines);
		}
		pts.forEach((p, i) => {
			const [x, y] = toScreen(p);
			el('circle', { cx: x, cy: y, r: 5.5, fill: PIECE[piece[i] % PIECE.length], stroke: '#0b0b0f', 'stroke-width': 1 }, dots);
		});
		label.textContent = pts.length < 2 ? 'add at least two points' : `D² = ${dg.d2}  ·  ${dg.edges.length} diameter pair${dg.edges.length === 1 ? '' : 's'}  ·  ${pts.length} points`;
		// Piece table: exact squared diameters
		const rows: string[] = [];
		let allOk = true;
		for (let c = 0; c < Math.max(k, 1); c++) {
			const mem = pts.filter((_, i) => piece[i] === c);
			let d2 = 0;
			for (const a of mem) for (const b of mem) d2 = Math.max(d2, enorm(a, b));
			const ok = pts.length < 2 || d2 < dg.d2;
			allOk &&= ok;
			rows.push(`<tr><td><span class="swatch" style="background:${PIECE[c % PIECE.length]}"></span></td><td>${mem.length}</td><td>${d2}</td><td class="${ok ? 'ok' : 'bad'}">${ok ? `< ${dg.d2} ✓` : `= ${dg.d2} ✗`}</td></tr>`);
		}
		table.innerHTML = `<table><thead><tr><th>piece</th><th>points</th><th>diam²</th><th>vs D²</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
		note.innerHTML =
			mode === 0
				? `Exact chromatic number of the diameter graph: <b>${k}</b>. ${k === 3 ? 'An odd cycle of diameter pairs (here a triangle or a longer odd loop) forces the third piece.' : k === 2 ? 'The diameter graph has no odd cycle, so two pieces already work.' : ''} In the plane it never exceeds 3, which is Borsuk's own theorem for ${tex`n = 2`}.`
				: `Pál's hexagon (blue) has width ${tex`D`} in three directions; the dashed cuts split it into three pentagons of diameter ${tex`\tfrac{\sqrt3}{2}D \approx ${(0.866 * D).toFixed(2)}`}. ${allOk ? 'Every piece checks smaller exactly.' : ''} This argument works for any bounded set, not only finite ones.`;
	}

	svg.addEventListener('click', (ev) => {
		const m = svg.getScreenCTM();
		if (!m) return;
		const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
		const q = enearest((pt.x - CX) / S, (CY - pt.y) / S);
		const [sx, sy] = toScreen(q);
		if (sx < 8 || sx > W - 8 || sy < 8 || sy > H - 8) return;
		const i = pts.findIndex((p) => p[0] === q[0] && p[1] === q[1]);
		if (i >= 0) pts.splice(i, 1);
		else pts.push(q);
		paint();
	});

	select(fig.controls, 'Set', PRESETS.map(([n]) => n), (i) => {
		pts = centred(PRESETS[i][1]());
		paint();
	});
	const modes: HTMLButtonElement[] = [];
	modes.push(button(fig.controls, 'Colour the diameter graph', () => setMode(0)));
	modes.push(button(fig.controls, "Pál's hexagon", () => setMode(1)));
	button(fig.controls, 'Clear', () => {
		pts = [];
		paint();
	});
	function setMode(i: number): void {
		mode = i;
		modes.forEach((b, k) => b.classList.toggle('on', k === i));
		paint();
	}
	readout(fig.controls).textContent = 'Click the lattice to edit the set.';
	setMode(0);
}
