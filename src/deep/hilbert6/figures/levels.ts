import { el } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { button, figure, readout, slider, whenVisible } from '../../figure';
import { areaFraction, chiHenderson, etaEnskog2D, meanSpeed, phasePlane, SHEAR_U, slabFields, type Preset } from '../math';
import { axes, C, canvasIn, choice, curve, diverging, gridIn, inferno, makeWorker, panelIn, polyline, reducedMotion, svgIn } from '../plot';
import type { Job, Reply } from '../worker';

const LAMBDA = 0.02;
const BINS = 24;
const XB = 64, VB = 48, VMAX = 3.2;

// Figure 1: one simulation of hard disks shown at the three levels of
// description: the disks themselves, the empirical one-particle density
// f(t, x, v) in a phase plane, and the hydrodynamic fields ρ, u, T in slabs
export function levelsFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 1',
		'One gas, three descriptions',
		`One exact simulation of ${tex`N`} hard disks on a periodic square of side 1, with mean free path ${tex`\lambda = 0.02`}. <b>Left</b>: the disks (drawn to scale), coloured by the velocity component that the initial condition disturbs. <b>Middle</b>: the empirical one-particle density ${tex`f(t, x, v)`}, the fraction of disks in each cell of the phase plane of ${tex`x`} and that velocity component. Boltzmann's equation is an equation for this picture. <b>Right</b>: the hydrodynamic fields, averaged in 24 vertical slabs: density ${tex`\rho/\bar\rho`}, mean velocity ${tex`u`} and temperature ${tex`T`}. Euler's and the Navier–Stokes equations are equations for these. In the <b>shear wave</b> the dashed curve is the Navier–Stokes prediction ${tex`u_y = U e^{-\nu k^2 t} \sin kx`}, with ${tex`k = 2\pi`} and the kinematic viscosity ${tex`\nu = \eta/\rho`} taken from Enskog's formula for this density; nothing is fitted. The <b>density bump</b> launches two sound waves; <b>hot | cold</b> starts with temperatures 1.6 and 0.4. The time readout counts mean free times ${tex`\tau = \lambda/\langle|v|\rangle`}. The profiles are averaged over the last few frames.`,
	);
	const grid = gridIn(fig.body, 'h6-three');
	const pA = panelIn(grid, 'Newton: the disks');
	const pB = panelIn(grid, 'Boltzmann: f(t, x, v)');
	const pC = panelIn(grid, 'Fluid: ρ, u, T');
	const A = canvasIn(pA, 1);
	const B = canvasIn(pB, 1);
	const svg = svgIn(pC, 360, 360, 'Density, velocity and temperature profiles across the box');

	let preset: Preset = 'shear';
	let N = 6000;
	let speed = 12; // mean free times per second
	let playing = !reducedMotion();
	let worker: Worker | null = null;
	let busy = false;
	let last: Extract<Reply, { type: 'live' }> | null = null;
	let smooth: { rho: Float64Array; u: Float64Array; T: Float64Array } | null = null;
	let phase: Float64Array | null = null;
	let started = false;
	const tau = LAMBDA / meanSpeed(1);

	const comp = (): 0 | 1 => (preset === 'shear' ? 1 : 0);

	const ctl = fig.controls;
	choice<Preset>(ctl, [['shear', 'shear wave'], ['bump', 'density bump'], ['hotcold', 'hot | cold']], preset, (v) => {
		preset = v;
		restart();
	});
	const playBtn = button(ctl, playing ? 'pause' : 'play', () => {
		playing = !playing;
		playBtn.textContent = playing ? 'pause' : 'play';
	});
	button(ctl, 'restart', () => restart());
	slider(ctl, 'disks N', { min: 2000, max: 10000, step: 1000, value: N }, (v) => {
		N = v;
		restart();
	});
	slider(ctl, 'speed', { min: 1, max: 40, step: 1, value: speed, format: (v) => `${v} τ/s` }, (v) => (speed = v));
	const out = readout(ctl);

	function restart(): void {
		if (!worker) return;
		smooth = null;
		phase = null;
		last = null;
		busy = true;
		const job: Job = { type: 'live-init', N, lambda: LAMBDA, preset, seed: 11 };
		worker.postMessage(job);
	}

	function start(): void {
		if (started) return;
		started = true;
		worker = makeWorker();
		worker.onmessage = (e: MessageEvent<Reply>) => {
			if (e.data.type !== 'live') return;
			busy = false;
			last = e.data;
			ingest();
			draw();
		};
		restart();
	}

	function ingest(): void {
		const s = last!;
		const f = slabFields(s.pos, s.vel, s.N, BINS);
		const u = comp() ? f.uy : f.ux;
		const a = smooth ? 0.35 : 1;
		if (!smooth) smooth = { rho: new Float64Array(BINS), u: new Float64Array(BINS), T: new Float64Array(BINS) };
		for (let b = 0; b < BINS; b++) {
			smooth.rho[b] += a * (f.rho[b] - smooth.rho[b]);
			smooth.u[b] += a * (u[b] - smooth.u[b]);
			smooth.T[b] += a * (f.T[b] - smooth.T[b]);
		}
		const p = phasePlane(s.pos, s.vel, s.N, comp(), XB, VB, VMAX);
		if (!phase) phase = p;
		else for (let k = 0; k < p.length; k++) phase[k] += 0.4 * (p[k] - phase[k]);
	}

	function drawDisks(): void {
		const s = last!;
		const { w } = A.resize();
		const ctx = A.ctx;
		ctx.fillStyle = '#0b0b0f';
		ctx.fillRect(0, 0, w, w);
		const r = Math.max(0.7, (s.eps / 2) * w);
		const k = comp();
		for (let i = 0; i < s.N; i++) {
			ctx.fillStyle = diverging(s.vel[2 * i + k] / 1.4);
			const x = s.pos[2 * i] * w, y = (1 - s.pos[2 * i + 1]) * w;
			if (r < 1.2) ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
			else {
				ctx.beginPath();
				ctx.arc(x, y, r, 0, 2 * Math.PI);
				ctx.fill();
			}
		}
		ctx.fillStyle = 'rgba(11,11,15,0.8)';
		ctx.fillRect(2, 2, 74, 20);
		ctx.fillStyle = C.text;
		ctx.font = '11px ui-monospace, monospace';
		ctx.fillText(`colour: v_${k ? 'y' : 'x'}`, 8, 16);
	}

	function drawPhase(): void {
		const { w } = B.resize();
		const ctx = B.ctx;
		const img = ctx.createImageData(XB, VB);
		const scale = 0.62; // the peak of a Maxwellian slab at density 1.6
		for (let bv = 0; bv < VB; bv++) {
			for (let bx = 0; bx < XB; bx++) {
				const [r, g, b] = inferno(Math.sqrt(phase![bx + XB * bv] / scale));
				const o = 4 * (bx + XB * (VB - 1 - bv));
				img.data[o] = r;
				img.data[o + 1] = g;
				img.data[o + 2] = b;
				img.data[o + 3] = 255;
			}
		}
		const off = document.createElement('canvas');
		off.width = XB;
		off.height = VB;
		off.getContext('2d')!.putImageData(img, 0, 0);
		ctx.imageSmoothingEnabled = true;
		ctx.drawImage(off, 0, 0, w, w);
		ctx.strokeStyle = 'rgba(255,255,255,0.25)';
		ctx.setLineDash([3, 4]);
		ctx.beginPath();
		ctx.moveTo(0, w / 2);
		ctx.lineTo(w, w / 2);
		ctx.stroke();
		ctx.setLineDash([]);
		ctx.fillStyle = C.text;
		ctx.font = '11px ui-monospace, monospace';
		ctx.fillText(`v_${comp() ? 'y' : 'x'} ↑  (±${VMAX})`, 8, 16);
		ctx.fillText('x →', w - 30, w - 8);
	}

	function drawFields(): void {
		svg.replaceChildren();
		const a = axes(svg, { l: 40, t: 28, w: 300, h: 280 }, [0, 1], [-0.8, 1.8], {
			xticks: [0, 0.25, 0.5, 0.75, 1],
			yticks: [-0.5, 0, 0.5, 1, 1.5],
			xlabel: 'x',
		});
		const xs = Array.from({ length: BINS }, (_, b) => (b + 0.5) / BINS);
		const s = smooth!;
		polyline(a, xs.map((x, b) => [x, s.rho[b]]), { stroke: C.gold, 'stroke-width': 2 });
		polyline(a, xs.map((x, b) => [x, s.T[b]]), { stroke: C.red, 'stroke-width': 2 });
		polyline(a, xs.map((x, b) => [x, s.u[b]]), { stroke: C.blue, 'stroke-width': 2 });
		if (preset === 'shear' && last) {
			const phi = areaFraction(last.N, last.eps);
			const T = 1 + (SHEAR_U * SHEAR_U) / 4 / 2; // roughly the mean thermal temperature during the decay
			const nu = etaEnskog2D(last.eps, T, phi) / last.N;
			const amp = SHEAR_U * Math.exp(-nu * 4 * Math.PI * Math.PI * last.t);
			curve(a, (x) => amp * Math.sin(2 * Math.PI * x), 0, 1, { stroke: C.text, 'stroke-width': 1.3, 'stroke-dasharray': '5 4' });
		}
		const items: [string, string, string?][] = [
			['ρ/ρ̄', C.gold],
			[comp() ? 'u_y' : 'u_x', C.blue],
			['T', C.red],
		];
		if (preset === 'shear') items.push(['Navier–Stokes', C.text, '5 4']);
		items.forEach(([t, c, d], i) => {
			const x = 46 + i * 70;
			el('line', { x1: x, x2: x + 14, y1: 14, y2: 14, stroke: c, 'stroke-width': 2, 'stroke-dasharray': d ?? '' }, svg);
			el('text', { x: x + 18, y: 18, fill: c, 'font-size': 11, 'font-family': 'ui-monospace, monospace' }, svg).textContent = t;
		});
	}

	function draw(): void {
		if (!last) return;
		drawDisks();
		drawPhase();
		drawFields();
		const phi = areaFraction(last.N, last.eps);
		out.textContent = `t = ${(last.t / tau).toFixed(1)} τ · ${last.collisions.toLocaleString('en')} collisions · area fraction ${(phi * 100).toFixed(1)}% · Enskog factor ${chiHenderson(phi).toFixed(3)}`;
	}

	whenVisible(fig.root, (_time, dt) => {
		start();
		if (!worker || busy || !playing || !last) return;
		busy = true;
		const job: Job = { type: 'live-step', dt: Math.max(0.0005, speed * tau * Math.min(dt || 1 / 60, 0.05)) };
		worker.postMessage(job);
	});
	addEventListener('resize', () => draw());
}
