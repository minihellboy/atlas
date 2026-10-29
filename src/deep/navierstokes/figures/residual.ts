import { el, text } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, whenVisible } from '../../figure';
import { tex, texBlock } from '../../../tex';
import { setPlaying, setRange, setSelected } from '../figure-ui';
import { residualBalance, type ResidualMode } from '../math';

const MODES: { id: ResidualMode; label: string; lesson: string }[] = [
	{ id: 'bare', label: 'No cancellation', lesson: 'The leftover grows with the large term. Defining a force after choosing an arbitrary exploding flow usually leaves a singular force.' },
	{ id: 'almost', label: '99.9% cancellation', lesson: 'A small fixed relative error still grows without bound as time runs out. A spectacular numerical cancellation at one scale is not enough.' },
	{ id: 'rough', label: 'Bounded, rough leftover', lesson: 'The leftover tends to zero, but its time derivative becomes unbounded. A bounded force is a much weaker requirement than a smooth force.' },
	{ id: 'smooth', label: 'Smooth leftover', lesson: 'Both large terms diverge, yet their sum is the constant 1. It extends smoothly through the endpoint; all of its time derivatives are zero.' },
];

export function residualFigure(host: HTMLElement): void {
	const fig = figure(host, 'Figure 6', 'The hard part is the leftover, not the size of each term',
		`An exact scalar analogy for the momentum residual, not a fluid solution. Here ${tex`\tau=1-t>0`}, ${tex`A=\tau^{-2}+g`}, ${tex`B=-c\tau^{-2}`} and ${tex`f=A+B`}. The plot uses magnitudes on logarithmic axes; the cards retain the signs. Its derivative is with respect to ${tex`t`}. Only the algebra of cancellation is illustrated. The full proof must also satisfy incompressibility, support conditions and estimates for every space-time derivative.`);
	const modes = document.createElement('div');
	modes.className = 'ns-mode-row';
	modes.setAttribute('role', 'group');
	modes.setAttribute('aria-label', 'Cancellation example');
	fig.body.appendChild(modes);
	let mode: ResidualMode = 'bare', decades = 0, playing = false;
	const lesson = document.createElement('p');
	lesson.className = 'ns-lesson';
	lesson.setAttribute('aria-live', 'polite');
	fig.body.appendChild(lesson);
	const budget = document.createElement('div');
	budget.className = 'ns-budget ns-residual-budget';
	budget.innerHTML = ['Large positive term A', 'Negative correction B', 'Leftover f = A + B', 'Time derivative |df/dt|'].map(label => `<div><span>${label}</span><b></b></div>`).join('');
	fig.body.appendChild(budget);
	const numbers = [...budget.querySelectorAll('b')];
	const wrap = document.createElement('div');
	wrap.className = 'ns-chart-scroll';
	wrap.tabIndex = 0;
	wrap.setAttribute('role', 'region');
	wrap.setAttribute('aria-label', 'Residual cancellation chart; scroll horizontally to read all time scales');
	fig.body.appendChild(wrap);
	const svg = el('svg', { viewBox: '0 0 850 330' }, wrap);
	const X0 = 65, X1 = 820, Y0 = 30, Y1 = 248;
	const px = (d: number): number => X0 + d / 6 * (X1 - X0);
	const py = (v: number): number => Y1 - (Math.log10(Math.max(1e-4, Math.abs(v))) + 4) / 23 * (Y1 - Y0);
	for (const e of [-4, 0, 4, 8, 12, 16]) {
		const y = py(10 ** e);
		el('line', { x1: X0, x2: X1, y1: y, y2: y, stroke: e === 0 ? '#424253' : '#252530' }, svg);
		text(svg, X0 - 8, y + 4, e === 0 ? '1' : `10^${e}`, { 'text-anchor': 'end' });
	}
	for (let d = 0; d <= 6; d++) text(svg, px(d), Y1 + 20, d === 0 ? '1' : `10^−${d}`, { 'text-anchor': d === 6 ? 'end' : 'middle' });
	text(svg, X1, 287, 'time remaining τ → 0', { 'text-anchor': 'end' });
	const series = [
		{ key: 'a', label: '|A|, positive term', color: '#b48cf2', dash: '' },
		{ key: 'remainder', label: '|f|, leftover', color: '#f2c14e', dash: '' },
		{ key: 'derivative', label: '|df/dt|', color: '#6fb3f2', dash: '5 4' },
	] as const;
	const paths = series.map(s => el('path', { fill: 'none', stroke: s.color, 'stroke-width': 2.4, 'stroke-dasharray': s.dash }, svg));
	series.forEach((s, i) => {
		const x = X0 + i * 240;
		el('line', { x1: x, x2: x + 20, y1: 314, y2: 314, stroke: s.color, 'stroke-width': 2, 'stroke-dasharray': s.dash }, svg);
		text(svg, x + 28, 318, s.label, { fill: s.color });
	});
	const cursor = el('line', { y1: Y0, y2: Y1, stroke: '#e4e4ee', 'stroke-dasharray': '2 4' }, svg);
	const math = document.createElement('details');
	math.className = 'ns-technical';
	math.innerHTML = `<summary>Read the algebra and the smoothness requirement</summary>
		${texBlock`f=(1-c)\tau^{-2}+g,\qquad \partial_t f=2(1-c)\tau^{-3}+\partial_tg.`}
		<p>For ${tex`c=0.999`}, the coefficient is small but the power is still singular. For ${tex`g=\sqrt\tau`}, ${tex`f\to0`} but ${tex`\partial_tf=-1/(2\sqrt\tau)`}. For ${tex`c=1,g=1`}, ${tex`f=1`} is smooth through ${tex`\tau=0`}. No amount of finite sampling by itself proves smoothness.</p>
		<p>In the paper, the residual is a vector field with spatial derivatives too. Removing only its leading divergence is insufficient: the construction improves errors to arbitrarily high orders and proves that every required derivative extends through the singular time.</p>`;
	fig.body.appendChild(math);
	function curves(): void {
		paths.forEach((path, j) => {
			let d = '';
			for (let i = 0; i <= 120; i++) {
				const x = i / 20, v = residualBalance(mode, 10 ** -x)[series[j].key];
				if (!v) continue; // zero has no ordinate on a logarithmic axis
				d += `${d ? 'L' : 'M'}${px(x).toFixed(1)} ${py(v).toFixed(1)}`;
			}
			path.setAttribute('d', d);
		});
	}
	function draw(): void {
		const tau = 10 ** -decades, v = residualBalance(mode, tau);
		[v.a, v.b, v.remainder, Math.abs(v.derivative)].forEach((x, i) => numbers[i].textContent = x === 0 ? '0' : x.toExponential(2));
		budget.dataset.mode = mode;
		cursor.setAttribute('x1', String(px(decades)));
		cursor.setAttribute('x2', String(px(decades)));
		out.textContent = `τ = ${tau.toExponential(1)} · ${mode === 'smooth' ? 'constant smooth remainder' : mode === 'rough' ? 'bounded remainder, singular derivative' : 'singular remainder'}`;
	}
	const choices = MODES.map(m => button(modes, m.label, () => {
		mode = m.id;
		choices.forEach((b, i) => setSelected(b, MODES[i].id === mode));
		lesson.textContent = m.lesson;
		curves();
		draw();
	}));
	setSelected(choices[0], true);
	choices.slice(1).forEach(b => setSelected(b, false));
	lesson.textContent = MODES[0].lesson;
	const time = slider(fig.controls, 'Time remaining τ', { min: 0, max: 6, step: 0.01, value: 0, format: v => (10 ** -v).toExponential(1) }, v => {
		decades = v;
		playing = false;
		setPlaying(play, playing);
		setRange(time, v, (10 ** -v).toExponential(1));
		draw();
	});
	setRange(time, 0, '1.0e+0');
	const play = button(fig.controls, 'Play', () => {
		if (decades >= 6) decades = 0;
		playing = !playing;
		setPlaying(play, playing);
	});
	setPlaying(play, playing);
	const out = readout(fig.controls);
	curves();
	draw();
	whenVisible(fig.root, (_t, dt) => {
		if (!playing) return;
		decades = Math.min(6, decades + dt * 0.65);
		if (decades >= 6) { playing = false; setPlaying(play, playing); }
		setRange(time, decades, (10 ** -decades).toExponential(1));
		draw();
	});
}
