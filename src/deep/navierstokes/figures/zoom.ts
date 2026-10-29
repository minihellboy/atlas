import { el, text } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { tex, texBlock } from '../../../tex';
import { coreBudget, coreNorms, coreScales, logSlope, profile } from '../math';
import { setPlaying, setRange, setSelected } from '../figure-ui';

const PX = 220; // canvas resolution
const W = 1100, H = 290;
const PEAK = 1 / Math.sqrt(2 * Math.E);

function paint(ctx: CanvasRenderingContext2D, img: ImageData, f: (x: number, y: number) => number, ss: number): void {
	const d = img.data;
	for (let j = 0; j < PX; j++)
		for (let i = 0; i < PX; i++) {
			let v = 0;
			for (let a = 0; a < ss; a++) for (let b = 0; b < ss; b++) v += f((i + (a + 0.5) / ss) / PX, (j + (b + 0.5) / ss) / PX);
			v /= ss * ss;
			const s = Math.max(-1, Math.min(1, v)), m = Math.abs(s) ** 0.8, o = (j * PX + i) * 4;
			const c = s >= 0 ? [242, 170, 80] : [111, 179, 242];
			d[o] = 13 + (c[0] - 13) * m;
			d[o + 1] = 13 + (c[1] - 13) * m;
			d[o + 2] = 18 + (c[2] - 18) * m;
			d[o + 3] = 255;
		}
	ctx.putImageData(img, 0, 0);
}

export function zoomFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 3',
		'A collapsing core: what the anisotropic self-similar scalings do to size, speed and energy',
		`The azimuthal velocity ${tex`u_\theta`} in a vertical slice through the axis (amber out of the page, blue into it) of a model core with the scalings of the OpenAI paper: radius ${tex`\ell_r = \tau^{1/2}`}, height ${tex`\ell_z = \tau^{1/2-h}`}, speed ${tex`\tau^{-1/2-h}`}, where ${tex`\tau = T - t`} is the time left. The profile shape is ours (the paper's is far more intricate); only the exponents are the paper's. Left, a fixed window: the core shrinks to a needle, faster in width than in height. Right, the same field in similarity variables ${tex`\xi = r/\ell_r`}, ${tex`\eta = z/\ell_z`}, scaled by its peak: it does not change. Below, the norms are integrated numerically on a grid at each ${tex`\tau`}, and the fitted exponents match the predicted ones. The energy goes to zero while the speed goes to infinity, and the scale-invariant ${tex`L^3`} norm is constant at ${tex`h = 0`} but creeps up like ${tex`\tau^{-4h/3}`} otherwise.`,
	);
	const grid = document.createElement('div');
	grid.className = 'zoom-grid';
	fig.body.appendChild(grid);
	const views = ['Fixed window: signed cross-axis distance and z ∈ [−1, 1]', 'Moving window: similarity coordinates ξ, η ∈ [−3, 3]'].map((label) => {
		const v = document.createElement('div');
		v.className = 'view';
		const c = document.createElement('canvas');
		c.width = c.height = PX;
		const p = document.createElement('p');
		v.append(c, p);
		grid.appendChild(v);
		const ctx = c.getContext('2d')!;
		return { c, ctx, p, label, img: ctx.createImageData(PX, PX) };
	});
	// Overlay for the fixed window: a ring marking the core when it is smaller than a pixel
	const overlay = el('svg', { viewBox: `0 0 ${PX} ${PX}`, style: 'position:absolute;left:0;top:0;width:100%;aspect-ratio:1;pointer-events:none' }, views[0].c.parentElement!);
	const ring = el('ellipse', { fill: 'none', stroke: '#e4e4ee', 'stroke-opacity': 0.6, 'stroke-dasharray': '2 2' }, overlay);
	const ringLabel = text(overlay, 0, 0, '', { 'font-size': 9, fill: '#c6c6d2' });

	const plot = document.createElement('div');
	plot.className = 'zoom-plot';
	plot.tabIndex = 0;
	plot.setAttribute('role', 'region');
	plot.setAttribute('aria-label', 'Core scaling chart; scroll horizontally for all time scales');
	fig.body.appendChild(plot);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, plot);
	svg.style.marginTop = '12px';
	const X0 = 70, X1 = 1080, Y0 = 34, Y1 = 250, LT0 = 0, LT1 = -6, LY0 = -3, LY1 = 4;
	const px = (lt: number): number => X0 + ((lt - LT0) / (LT1 - LT0)) * (X1 - X0);
	const py = (ly: number): number => Y1 - ((Math.max(LY0, Math.min(LY1, ly)) - LY0) / (LY1 - LY0)) * (Y1 - Y0);
	for (let e = LY0; e <= LY1; e++) {
		el('line', { x1: X0, x2: X1, y1: py(e), y2: py(e), stroke: e === 0 ? '#2e2e3a' : '#1c1c26' }, svg);
		text(svg, X0 - 8, py(e) + 3, e === 0 ? '1' : `10^${e}`, { 'font-size': 9, 'text-anchor': 'end', fill: '#5c5c6c' });
	}
	for (let e = LT0; e >= LT1; e--) {
		el('line', { x1: px(e), x2: px(e), y1: Y0, y2: Y1, stroke: '#1c1c26' }, svg);
		text(svg, px(e), Y1 + 14, e === 0 ? '1' : `10^${e}`, { 'font-size': 9, 'text-anchor': 'middle', fill: '#5c5c6c' });
	}
	text(svg, X1, Y1 + 32, 'time left before blowup, τ = T − t  →  0', { 'font-size': 10, 'text-anchor': 'end', fill: '#8a8a9a' });
	text(svg, X0, Y0 - 14, 'each quantity relative to its value at τ = 1 (log scale)', { 'font-size': 10.5, fill: '#8a8a9a' });
	const SERIES = [
		{ key: 'linf', label: 'max speed ‖u‖∞', color: '#f07a6e', pred: (h: number) => -0.5 - h },
		{ key: 'energy', label: 'kinetic energy', color: '#6fb3f2', pred: (h: number) => 0.5 - 3 * h },
		{ key: 'l3', label: '‖u‖ in L³ (scale-invariant)', color: '#b48cf2', pred: (h: number) => (-4 * h) / 3 },
		{ key: 're', label: 'swirl Reynolds number', color: '#5fd3a6', pred: (h: number) => -h },
	] as const;
	const paths = SERIES.map((s) => el('path', { fill: 'none', stroke: s.color, 'stroke-width': 2 }, svg));
	const dots = SERIES.map((s) => el('circle', { r: 4, fill: s.color }, svg));
	const ends = SERIES.map((s) => text(svg, 0, 0, s.label, { 'font-size': 10.5, fill: s.color, 'text-anchor': 'end' }));
	const cursor = el('line', { y1: Y0, y2: Y1, stroke: '#e4e4ee', 'stroke-opacity': 0.4 }, svg);
	// Exponent table and scaling notes, as an HTML column beside the two views
	const info = document.createElement('div');
	info.className = 'zoom-info';
	info.innerHTML = `<table><tr><th>exponent of τ</th><th>predicted</th><th>fitted</th></tr>${SERIES.map((s) => `<tr><td><i style="background:${s.color}"></i>${s.label}</td><td class="p"></td><td class="f"></td></tr>`).join('')}</table><p class="z1"></p><p class="z2"></p><p>The Navier–Stokes symmetry u ↦ λu(λx, λ²t) maps the energy E to E/λ: zooming in is cheap. Fitted slopes come from grid integrals at 37 values of τ.</p>`;
	grid.appendChild(info);
	const budget = document.createElement('div');
	budget.className = 'ns-budget ns-core-budget';
	budget.innerHTML = '<div><span>Relative core volume scale</span><b class="ns-volume"></b></div><div><span>Relative speed squared</span><b class="ns-speed-squared"></b></div><div><span>Their product: relative core energy</span><b class="ns-core-energy"></b></div>';
	grid.after(budget);
	const derivation = document.createElement('details');
	derivation.className = 'ns-technical';
	derivation.innerHTML = `<summary>Derive the energy budget and the critical L³ exponent</summary>
		<p>The core has two radial dimensions and one axial dimension. For a fixed profile shape, the constants cancel in ratios to ${tex`\tau=1`}:</p>
		${texBlock`V_{\rm core}\sim\ell_r^2\ell_z\sim\tau^{3/2-h},\qquad U^2\sim\tau^{-1-2h}.`}
		${texBlock`E_{\rm core}\sim V_{\rm core}U^2\sim\tau^{1/2-3h}\longrightarrow0.`}
		<p>This concerns the energy in the shrinking core. The theorem bounds the <em>total</em> energy of the whole solution; it does not say total energy tends to zero.</p>
		${texBlock`\|u\|_{L^q({\rm core})}\sim U V_{\rm core}^{1/q}\sim\tau^{-1/2-h+(3/2-h)/q}.`}
		<p>At ${tex`q=3`}, the exponent is ${tex`-4h/3`}: the critical norm grows even as energy shrinks. At ${tex`h=0`}, that norm stays constant for this illustrative profile. This is scaling arithmetic, not a construction of an unforced self-similar solution.</p>`;
	budget.after(derivation);
	const rows = [...info.querySelectorAll('tr')].slice(1).map((tr) => [tr.querySelector('.p')!, tr.querySelector('.f')!]);
	const scal = info.querySelector('.z1')!, scal2 = info.querySelector('.z2')!;

	let h = 0.009, lt = 0, playing = false;
	let base: Record<string, number> = {};

	function curves(): void {
		const taus: number[] = [], vals: Record<string, number[]> = { linf: [], energy: [], l3: [], re: [] };
		for (let i = 0; i <= 36; i++) {
			const tau = 10 ** (LT0 + (i / 36) * (LT1 - LT0));
			const n = coreNorms(tau, h);
			taus.push(tau);
			for (const s of SERIES) vals[s.key].push(n[s.key]);
		}
		base = Object.fromEntries(SERIES.map((s) => [s.key, vals[s.key][0]]));
		SERIES.forEach((s, k) => {
			paths[k].setAttribute('d', taus.map((t, i) => `${i ? 'L' : 'M'}${px(Math.log10(t)).toFixed(1)} ${py(Math.log10(vals[s.key][i] / base[s.key])).toFixed(1)}`).join(''));
			const yEnd = py(Math.log10(vals[s.key][36] / base[s.key]));
			ends[k].setAttribute('x', String(X1 - 4));
			ends[k].setAttribute('y', String(yEnd + (s.key === 'energy' ? 16 : s.key === 're' ? 14 : -8)));
			rows[k][0].textContent = s.pred(h).toFixed(4);
			rows[k][1].textContent = logSlope(taus, vals[s.key]).toFixed(4);
		});
	}

	function draw(): void {
		const tau = 10 ** lt, { lr, lz, amp } = coreScales(tau, h);
		// Physical window: x = signed distance from the axis, y = height
		const ss = lr < 4 / PX ? 2 : 1;
		paint(views[0].ctx, views[0].img, (x, y) => {
			const r = 2 * x - 1, z = 1 - 2 * y;
			return Math.sign(r) * profile(Math.abs(r) / lr, z / lz) / PEAK;
		}, ss);
		paint(views[1].ctx, views[1].img, (x, y) => {
			const xi = 6 * x - 3, eta = 3 - 6 * y;
			return Math.sign(xi) * profile(Math.abs(xi), eta) / PEAK;
		}, 1);
		const rx = (lr * 1.6 * PX) / 2, ry = (lz * 1.6 * PX) / 2;
		const tiny = lr * PX < 6;
		ring.setAttribute('cx', String(PX / 2));
		ring.setAttribute('cy', String(PX / 2));
		ring.setAttribute('rx', String(Math.max(rx, 4)));
		ring.setAttribute('ry', String(Math.max(ry, 4)));
		ring.setAttribute('stroke-opacity', tiny ? '0.7' : '0');
		ringLabel.setAttribute('x', String(PX / 2 + Math.max(rx, 4) + 4));
		ringLabel.setAttribute('y', String(PX / 2 - Math.max(ry, 4) - 2));
		ringLabel.textContent = tiny ? 'core (sub-pixel)' : '';
		views[0].p.innerHTML = `${views[0].label}<br>ℓ<sub>r</sub> = <b>${lr.toExponential(1)}</b>, ℓ<sub>z</sub> = <b>${lz.toExponential(1)}</b>, ℓ<sub>z</sub>/ℓ<sub>r</sub> = ${(lz / lr).toFixed(2)}`;
		views[1].p.innerHTML = `${views[1].label}<br>peak speed <b>${(amp * PEAK).toExponential(2)}</b> · both colour scales relative to the current peak`;
		const n = coreNorms(tau, h);
		const b = coreBudget(tau, h);
		budget.querySelector('.ns-volume')!.textContent = `${b.volume.toExponential(2)}×`;
		budget.querySelector('.ns-speed-squared')!.textContent = `${b.speedSquared.toExponential(2)}×`;
		budget.querySelector('.ns-core-energy')!.textContent = `${b.energy.toExponential(2)}×`;
		SERIES.forEach((s, k) => {
			dots[k].setAttribute('cx', px(lt).toFixed(1));
			dots[k].setAttribute('cy', py(Math.log10(n[s.key] / base[s.key])).toFixed(1));
		});
		cursor.setAttribute('x1', px(lt).toFixed(1));
		cursor.setAttribute('x2', px(lt).toFixed(1));
		scal.innerHTML = `Zoom factor relative to τ = 1: λ = 1/ℓ<sub>r</sub> = <b>${(1 / lr).toPrecision(3)}</b>`;
		scal2.innerHTML = `Peak speed ×<b>${(n.linf / base.linf).toPrecision(3)}</b>, energy ×<b>${(n.energy / base.energy).toPrecision(3)}</b>, L³ norm ×<b>${(n.l3 / base.l3).toPrecision(4)}</b>`;
		out.textContent = `τ = ${tau.toExponential(1)} · h = ${h.toFixed(3)} · ${h === 0 ? 'isotropic reference; outside the paper’s range' : h >= 0.01 ? 'exaggerated; outside the paper’s 0 < h < 0.01' : 'within the paper’s range 0 < h < 0.01'}`;
	}

	const play = button(fig.controls, 'Play', () => {
		playing = !playing;
		setPlaying(play, playing);
	});
	setPlaying(play, playing);
	const tauIn = slider(fig.controls, 'Time remaining τ', { min: LT1, max: LT0, step: 0.01, value: lt, format: (v) => (10 ** v).toExponential(1) }, (v) => {
		lt = v;
		playing = false;
		setPlaying(play, playing);
		setRange(tauIn, lt, (10 ** lt).toExponential(1));
		draw();
	});
	setRange(tauIn, lt, (10 ** lt).toExponential(1));
	const hIn = slider(fig.controls, 'Anisotropy h', { min: 0, max: 0.1, step: 0.001, value: h, format: (v) => v.toFixed(3) }, (v) => {
		h = v;
		updatePresets();
		curves();
		draw();
	});
	const setH = (v: number): void => {
		h = v;
		setRange(hIn, v, v.toFixed(3));
		updatePresets();
		curves();
		draw();
	};
	const presets = [[0, 'Isotropic reference: h = 0'], [0.009, 'Paper range: h = 0.009'], [0.08, 'Exaggerated: h = 0.08']] as const;
	const presetButtons = presets.map(([v, label]) => button(fig.controls, label, () => setH(v)));
	function updatePresets(): void {
		presetButtons.forEach((b, i) => setSelected(b, Math.abs(h - presets[i][0]) < 1e-10));
		hIn.setAttribute('aria-valuetext', h.toFixed(3));
	}
	spacer(fig.controls);
	const out = readout(fig.controls);

	updatePresets();
	curves();
	draw();
	whenVisible(fig.root, (_t, dt) => {
		if (!playing) return;
		lt -= dt * 0.8;
		if (lt < LT1) lt = LT0;
		setRange(tauIn, lt, (10 ** lt).toExponential(1));
		draw();
	});
}
