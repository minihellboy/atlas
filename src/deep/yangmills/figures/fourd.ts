import { el, text } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { tex } from '../../../tex';
import { Lattice, plaq4DStrong, plaq4DWeak, Series } from '../math';
import { curvePath, errPoint, legend, plaqColor, plotFrame } from './draw';

const W = 1100, H = 520;
const BSTEP = 0.2, BMAX = 4;
const THERM = 20, MEAS = 50;
const BUDGET = 6; // ms of sweeping per frame

interface Run {
	dir: 1 | -1;
	pts: { beta: number; mean: number; err: number }[];
	color: string;
}

// Figure 6: a real 4D lattice. β is stepped through a grid; at each value the
// lattice is thermalised and the mean plaquette (all six planes) measured.
// The strong- and weak-coupling asymptotes are drawn for comparison.
export function fourDFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 6',
		'Four dimensions: from strong to weak coupling',
		`A periodic ${tex`L^4`} lattice (${tex`4 \times 4 \times 4 \times 4`} = 1,024 links, or ${tex`6^4`} = 5,184), one heat-bath and two overrelaxation sweeps per step, ${THERM} steps to equilibrate and ${MEAS} to measure at each ${tex`\beta`}. Left: the 16 (or 36) ${tex`xy`}-slices of the lattice, coloured by ${tex`\operatorname{Re} U_p`} in the ${tex`xy`}-plane. Right: the measured plaquette, the strong-coupling asymptote ${tex`\beta/4`} and the weak-coupling asymptote ${tex`1 - 3/(4\beta)`}, which counts nine transverse gluon modes per site sharing six plaquettes (equipartition). The bend between them near ${tex`\beta \approx 2.2`} is a smooth crossover, not a phase transition: ${tex`\mathrm{SU}(2)`} with the Wilson action has none at zero temperature. Run the sweep up from a random start and down from an ordered one: the two agree, there is no hysteresis. Below, the slope ${tex`d\langle P\rangle/d\beta`} from finite differences peaks at the crossover.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);

	let L = 4;
	let lat = new Lattice(4, L, (Math.random() * 2 ** 31) | 0);
	lat.hot();

	// --- Slices -----------------------------------------------------------------------
	const SX = 24, SY = 52, SW = 330;
	const sliceTitle = text(svg, SX, 24, '', { 'font-size': 12, fill: '#8a8a9a' });
	const sliceG = el('g', {}, svg);
	let cells: SVGRectElement[] = [];
	function buildSlices(): void {
		sliceG.replaceChildren();
		cells = [];
		const gap = 8, cell = Math.floor((SW - gap * (L - 1)) / (L * L));
		const block = cell * L + gap;
		for (let s = 0; s < lat.V; s++) {
			const [x, y, z, t] = lat.coords(s);
			cells.push(el('rect', { x: SX + t * block + x * cell, y: SY + z * block + (L - 1 - y) * cell, width: cell - 1, height: cell - 1 }, sliceG));
		}
		for (let t = 0; t < L; t++) text(sliceG, SX + t * block + (cell * L) / 2, SY + L * block + 8, `t=${t}`, { 'font-size': 9, 'text-anchor': 'middle', fill: '#5c5c6c' });
		for (let z = 0; z < L; z++) text(sliceG, SX - 4, SY + z * block + (cell * L) / 2 + 3, `z=${z}`, { 'font-size': 9, 'text-anchor': 'end', fill: '#5c5c6c' });
		sliceTitle.textContent = `the ${L}⁴ lattice as ${L * L} xy-slices (one row per z, one column per t)`;
	}
	buildSlices();

	// --- Plot ---------------------------------------------------------------------------
	const P = plotFrame(svg, {
		x0: 450, y0: 52, w: 610, h: 300, xmin: 0, xmax: BMAX, ymin: 0, ymax: 1,
		xticks: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4], yticks: [0, 0.2, 0.4, 0.6, 0.8, 1], ylabel: '⟨½ Tr U_p⟩, all six planes', yfmt: (v) => v.toFixed(1),
	});
	el('rect', { x: P.X(2.0), y: P.y0, width: P.X(2.45) - P.X(2.0), height: P.h, fill: '#f2c14e', 'fill-opacity': 0.05 }, P.g);
	text(P.g, P.X(2.22), P.y0 + 14, 'crossover', { 'font-size': 10, fill: '#8a7a50', 'text-anchor': 'middle' });
	el('path', { d: curvePath(P, plaq4DStrong, 0, 3.2), fill: 'none', stroke: '#b48cf2', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, P.g);
	el('path', { d: curvePath(P, plaq4DWeak, 1.4, BMAX), fill: 'none', stroke: '#6fb3f2', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, P.g);
	legend(svg, P.x0 + 16, P.y0 + 24, '#b48cf2', 'strong coupling β/4', true);
	legend(svg, P.x0 + 16, P.y0 + 44, '#6fb3f2', 'weak coupling 1 − 3/(4β)', true);
	legend(svg, P.x0 + 16, P.y0 + 64, '#5fd3a6', 'measured, β ↑ from a random start', false, true);
	legend(svg, P.x0 + 16, P.y0 + 84, '#f2c14e', 'measured, β ↓ from an ordered start', false, true);
	const ptsG = el('g', {}, svg);
	const cursor = el('line', { y1: P.y0, y2: P.y0 + P.h, stroke: '#e4e4ee', 'stroke-opacity': 0.35 }, svg);

	const D = plotFrame(svg, {
		x0: 450, y0: 400, w: 610, h: 70, xmin: 0, xmax: BMAX, ymin: 0, ymax: 0.45,
		xticks: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4], yticks: [0, 0.2, 0.4], xlabel: 'β = 4/g²', ylabel: 'slope d⟨P⟩/dβ (finite differences)', yfmt: (v) => v.toFixed(1),
	});
	const slopeG = el('g', {}, svg);

	// --- Runs ----------------------------------------------------------------------------
	const runs: Run[] = [];
	let run: Run | null = null;
	let beta = 0, step = 0, series = new Series(), playing = true, speed = 1;
	let msPerSweep = 0;
	let autoDown = true;

	function startRun(dir: 1 | -1): void {
		if (dir === 1) lat.hot();
		else lat.cold();
		run = { dir, pts: [], color: dir === 1 ? '#5fd3a6' : '#f2c14e' };
		for (let i = runs.length - 1; i >= 0; i--) if (runs[i].dir === dir) runs.splice(i, 1);
		runs.push(run);
		beta = dir === 1 ? BSTEP : BMAX;
		step = 0;
		series = new Series();
		playing = true;
		pause.textContent = 'Pause';
	}

	function advance(): void {
		if (!run) return;
		lat.sweep(beta, 2);
		step++;
		if (step > THERM) series.push(lat.meanPlaquette());
		if (step >= THERM + MEAS) {
			run.pts.push({ beta, mean: series.mean(), err: series.error() });
			run.pts.sort((a, b) => a.beta - b.beta);
			const next = Math.round((beta + run.dir * BSTEP) * 10) / 10;
			if (next < BSTEP - 1e-9 || next > BMAX + 1e-9) {
				const done = run.dir;
				run = null;
				// First visit: follow the run up from a random start with the run down from an ordered one
				if (autoDown && done === 1) {
					autoDown = false;
					startRun(-1);
				}
				return;
			}
			beta = next;
			step = 0;
			series = new Series();
		}
	}

	function draw(): void {
		for (let s = 0; s < lat.V; s++) cells[s].setAttribute('fill', plaqColor(lat.plaquette(s, 0, 1)[0]));
		ptsG.replaceChildren();
		slopeG.replaceChildren();
		for (const r of runs) {
			for (const p of r.pts) errPoint(ptsG, P.X(p.beta) + r.dir * 2, P.Y(p.mean), P.Y(p.mean - 2 * p.err), P.Y(p.mean + 2 * p.err), r.color, 3.5);
			for (let i = 1; i < r.pts.length - 1; i++) {
				const a = r.pts[i - 1], b = r.pts[i + 1];
				if (Math.abs(b.beta - a.beta - 2 * BSTEP) > 1e-6) continue;
				const sl = (b.mean - a.mean) / (b.beta - a.beta);
				el('circle', { cx: D.X(r.pts[i].beta) + r.dir * 2, cy: D.Y(Math.max(0, Math.min(0.45, sl))), r: 2.8, fill: r.color }, slopeG);
			}
		}
		if (run) {
			cursor.setAttribute('x1', String(P.X(beta)));
			cursor.setAttribute('x2', String(P.X(beta)));
			cursor.setAttribute('stroke-opacity', '0.35');
		} else cursor.setAttribute('stroke-opacity', '0');
		const phase = !run ? 'done' : step <= THERM ? `equilibrating ${step}/${THERM}` : `measuring ${step - THERM}/${MEAS}`;
		status.textContent = `${L}⁴ · ${(lat.V * 4).toLocaleString('en')} links · ${run ? `β = ${beta.toFixed(1)} · ${phase}` : 'idle'} · ${msPerSweep.toFixed(2)} ms per step (3 sweeps)`;
	}

	button(fig.controls, 'β ↑ from hot start', () => ((autoDown = false), startRun(1)));
	button(fig.controls, 'β ↓ from cold start', () => ((autoDown = false), startRun(-1)));
	const pause = button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Run';
	});
	const sizeBtn = button(fig.controls, 'Lattice 4⁴', () => {
		L = L === 4 ? 6 : 4;
		autoDown = false;
		sizeBtn.textContent = `Lattice ${L}⁴`;
		lat = new Lattice(4, L, (Math.random() * 2 ** 31) | 0);
		lat.hot();
		runs.length = 0;
		run = null;
		buildSlices();
		draw();
	});
	slider(fig.controls, 'speed', { min: 0.1, max: 1, step: 0.1, value: speed, format: (v) => `${Math.round(v * 100)}%` }, (v) => (speed = v));
	spacer(fig.controls);
	const status = readout(fig.controls);

	startRun(1);
	draw();
	let acc = 0;
	whenVisible(svg, () => {
		if (!playing || !run) {
			draw();
			return;
		}
		// Sweep for up to BUDGET·speed ms, at least one step per frame
		const t0 = performance.now();
		let n = 0;
		acc += speed;
		if (acc < 1 && speed < 1) {
			draw();
			return;
		}
		acc = 0;
		do {
			advance();
			n++;
		} while (run && performance.now() - t0 < BUDGET * Math.max(0.2, speed));
		msPerSweep = (performance.now() - t0) / n;
		draw();
	});
}
