import { el } from '../../../overview/thumbs/svg';
import { button, figure, readout, whenVisible } from '../../figure';
import { tex, texBlock } from '../../../tex';
import { labelMath, setSelected } from '../figure-ui';

// A storyboard of paper §2, not a numerical solution or a geometric profile.
const STAGES = [
	{
		label: 'Build the core', title: 'A shrinking vortex leaves an unpaid momentum bill',
		body: 'The central flow spirals inward and escapes along the axis. Joining it to the exterior leaves a growing imbalance in the surrounding annulus. The background alone would need a singular external force.',
		math: `${texBlock`\mathcal F[U,P]=\partial_tU+(U\cdot\nabla)U-\nu\Delta U+\nabla P.`}<p>In the core, the leading profile balances momentum. In the joining annulus, the residual of the background is unbounded as ${tex`t\uparrow1`}. The task is to change the flow so that its full residual extends smoothly.</p>`,
	},
	{
		label: 'Seed pulses', title: 'A small smooth input seeds oscillatory packets',
		body: 'Two families of disturbances occupy rings around the core. Their starting amplitudes can be tiny: the background flow will amplify them. The patches in this cut represent cross-sections of complete rings.',
		math: `<p>The oscillations have rapidly varying phases and localised envelopes. Their seed forcing is extremely small; the growing disturbances subsequently exchange energy and momentum with the background. This does not require an infinite external input.</p>`,
	},
	{
		label: 'Amplify in shear', title: 'The existing flow amplifies the disturbances',
		body: 'Neighbouring layers move at different speeds. That shear changes the wavevectors and polarisations of the packets and amplifies them. Increasingly short wavelengths also make viscous damping stronger.',
		math: `<p>The paper combines rotational and axial shear. Axisymmetry means independence of the angle; it does not require reflection symmetry in height. A small axial bias prevents the regions where these amplification mechanisms weaken from coinciding. Viscosity remains active: damping depends on ${tex`\nu|k(t)|^2`}, where ${tex`k(t)`} is the evolving wavevector.</p>`,
	},
	{
		label: 'Transfer momentum', title: 'Oscillations push through their quadratic average',
		body: 'Back-and-forth velocities can average to zero while their momentum flux does not. The spatial variation of that flux supplies the missing contribution in the annulus. The links in the drawing indicate this coupling, not computed force directions.',
		math: `${texBlock`R=\langle w\otimes w\rangle,\qquad \mathcal F[U,P]+\nabla\cdot R\approx f.`}<p>The stress tensor ${tex`R`} records correlations between perturbation velocities. It is its divergence, not a spatially constant stress, that enters the mean momentum balance. The next figure computes the simplest quadratic averaging identity behind this idea.</p>`,
	},
	{
		label: 'Damp and correct', title: 'Replace pulses, then remove errors to every order',
		body: 'Viscosity damps each packet after its useful growth. Successive families supply momentum at later, finer scales. Corrections and a smooth exterior leave a force that stays smooth through the singular time.',
		math: `<p>The construction controls oscillatory and mean errors at arbitrarily high orders. An exact heat exterior permits localisation; compact spatial support then permits periodisation. Cancelling one leading term or drawing a finite number of pulses does not perform this infinite-scale argument.</p>`,
	},
];

export function mechanismFigure(host: HTMLElement): void {
	const fig = figure(host, 'Figure 7', 'How the construction uses its own motion to supply momentum',
		'Schematic reading of §2.1–2.3 of the paper. These are stages of the construction, not five measured times in a computed flow. Geometry, ring positions and arrow lengths are illustrative. The central-flow arrows indicate inward motion and axial escape; the full profile also has radial outflow elsewhere. Blue and green distinguish pulse families. This animation does not integrate the Navier–Stokes equations.');
	const steps = document.createElement('div');
	steps.className = 'ns-mode-row';
	steps.setAttribute('role', 'group');
	steps.setAttribute('aria-label', 'Construction stages');
	fig.body.appendChild(steps);
	const grid = document.createElement('div');
	grid.className = 'ns-mechanism-grid';
	fig.body.appendChild(grid);
	const visual = document.createElement('div');
	grid.appendChild(visual);
	const svg = el('svg', { viewBox: '0 0 360 310', class: 'ns-mechanism-map', role: 'img', 'aria-label': 'Central vortex, surrounding annulus and two families of ring-shaped pulses' }, visual);
	const defs = el('defs', {}, svg);
	const marker = el('marker', { id: 'ns-flow-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, defs);
	el('path', { d: 'M0 0L10 5L0 10Z', fill: '#f2c14e' }, marker);
	el('ellipse', { cx: 180, cy: 150, rx: 108, ry: 133, fill: '#6fb3f2', 'fill-opacity': 0.055, stroke: '#5b6d86', 'stroke-dasharray': '4 5' }, svg);
	el('ellipse', { cx: 180, cy: 150, rx: 29, ry: 105, fill: '#f07a6e', 'fill-opacity': 0.22, stroke: '#f07a6e' }, svg);
	el('line', { x1: 180, x2: 180, y1: 14, y2: 286, stroke: '#a2a2b3', 'stroke-dasharray': '2 5', 'stroke-opacity': 0.65 }, svg);
	for (const d of ['M25 150L145 150', 'M335 150L215 150', 'M180 111L180 31', 'M180 189L180 269']) el('path', { d, fill: 'none', stroke: '#f2c14e', 'stroke-width': 2, 'marker-end': 'url(#ns-flow-arrow)' }, svg);
	el('ellipse', { cx: 180, cy: 150, rx: 46, ry: 15, fill: 'none', stroke: '#f2c14e', 'stroke-opacity': 0.6 }, svg);
	const parcel = el('circle', { cx: 226, cy: 150, r: 4, fill: '#f2c14e' }, svg);
	const packets: { g: SVGGElement; wave: SVGPathElement }[] = [];
	for (const x of [94, 266]) for (let j = 0; j < 4; j++) {
		const y = 66 + j * 55, color = j % 2 ? '#5fd3a6' : '#6fb3f2';
		const g = el('g', { transform: `translate(${x} ${y})` }, svg);
		el('rect', { x: -18, y: -14, width: 36, height: 28, rx: 5, fill: color, 'fill-opacity': 0.12, stroke: color }, g);
		const wave = el('path', { fill: 'none', stroke: color, 'stroke-width': 1.7 }, g);
		packets.push({ g, wave });
	}
	const coupling = el('g', { stroke: '#b48cf2', 'stroke-width': 3, 'stroke-dasharray': '3 4', opacity: 0 }, svg);
	for (const d of ['M113 80Q145 80 157 104', 'M247 220Q215 220 203 196']) el('path', { d, fill: 'none' }, coupling);
	const key = document.createElement('p');
	key.className = 'ns-diagram-key';
	key.innerHTML = '<span>Amber: central flow and swirl</span><span>Red: collapsing core</span><span>Blue / green: pulse families in the annulus</span>';
	visual.appendChild(key);
	const info = document.createElement('div');
	info.className = 'ns-stage-info';
	info.setAttribute('aria-live', 'polite');
	grid.appendChild(info);
	const heading = document.createElement('h3'), body = document.createElement('p');
	info.append(heading, body);
	const details = document.createElement('details');
	details.className = 'ns-technical';
	details.innerHTML = '<summary>Technical view of this stage</summary><div></div>';
	info.appendChild(details);
	let stage = 0, elapsed = 0, phase = 0, playing = false;
	const choices = STAGES.map((s, i) => button(steps, `${i + 1}. ${s.label}`, () => select(i)));
	function labelPlay(): void {
		play.textContent = playing ? 'Pause stages' : 'Play stages';
		play.setAttribute('aria-label', play.textContent);
	}
	function select(i: number, animate = false): void {
		stage = i;
		elapsed = 0;
		if (!animate) { playing = false; labelPlay(); }
		choices.forEach((b, j) => setSelected(b, i === j));
		heading.textContent = STAGES[i].title;
		body.textContent = STAGES[i].body;
		details.querySelector('div')!.innerHTML = STAGES[i].math;
		labelMath(details, STAGES[i].label);
		out.textContent = `Stage ${i + 1} of ${STAGES.length} · schematic, not a fluid simulation`;
		draw();
	}
	function draw(): void {
		const opacity = [0, 0.25, 0.95, 0.95, 0.16][stage];
		packets.forEach(({ g, wave }, i) => {
			g.setAttribute('opacity', String(opacity));
			let d = '';
			for (let j = 0; j <= 40; j++) {
				const x = -15 + j * 0.75;
				const y = Math.sin(j * (stage >= 2 ? 0.8 : 0.4) + phase * 3 + i) * (stage === 1 ? 2 : 6);
				d += `${j ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
			}
			wave.setAttribute('d', d);
		});
		coupling.setAttribute('opacity', stage === 3 ? '1' : '0');
		parcel.setAttribute('cx', String(180 + 46 * Math.cos(phase * 2)));
		parcel.setAttribute('cy', String(150 + 15 * Math.sin(phase * 2)));
	}
	const play = button(fig.controls, 'Play stages', () => {
		if (!playing && stage === STAGES.length - 1) select(0);
		playing = !playing;
		labelPlay();
	});
	const out = readout(fig.controls);
	select(0);
	whenVisible(fig.root, (_t, dt) => {
		if (!playing) return;
		phase += dt;
		elapsed += dt;
		if (elapsed >= 7.5) {
			if (stage < STAGES.length - 1) select(stage + 1, true);
			else { playing = false; labelPlay(); }
		}
		draw();
	});
}
