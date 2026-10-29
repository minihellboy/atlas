import { el, text } from '../overview/thumbs/svg';
import { button, figure, whenVisible } from './figure';
import './study.css';

export const ink = { gold: '#f2c14e', green: '#5fd3a6', blue: '#6fb3f2', red: '#f07a6e', muted: '#9a9aaa', line: '#30303d', text: '#e4e4ee' };

export function studyFigure(host: HTMLElement, label: string, title: string, caption: string) {
	const fig = figure(host, label, title, caption);
	fig.root.classList.add('study-figure');
	return fig;
}

export function panel(parent: HTMLElement, title: string): HTMLElement {
	const p = document.createElement('div');
	p.className = 'study-panel';
	const h = document.createElement('h3');
	h.textContent = title;
	p.appendChild(h);
	parent.appendChild(p);
	return p;
}

export function chart(parent: HTMLElement, title: string, height = 300): SVGSVGElement {
	return el('svg', { viewBox: `0 0 500 ${height}`, role: 'img', 'aria-label': title }, parent);
}

export function label(svg: SVGElement, x: number, y: number, value: string, color: string = ink.muted, size = 12): SVGTextElement {
	return text(svg, x, y, value, { fill: color, 'font-size': size, 'font-family': 'ui-monospace, monospace' });
}

export function select(parent: HTMLElement, title: string, choices: string[], onChange: (index: number) => void): HTMLSelectElement {
	const wrap = document.createElement('label');
	wrap.textContent = title;
	const input = document.createElement('select');
	choices.forEach((choice, i) => input.add(new Option(choice, String(i))));
	input.addEventListener('change', () => onChange(input.selectedIndex));
	wrap.appendChild(input);
	parent.appendChild(wrap);
	return input;
}

// Opt-in motion; the slider remains usable with reduced motion enabled.
export function playback(parent: HTMLElement, root: HTMLElement, step: (dt: number) => void): void {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)');
	let playing = false;
	const paint = (): void => {
		b.disabled = reduced.matches;
		b.textContent = reduced.matches ? 'Motion reduced' : playing ? 'Pause' : 'Play';
		b.setAttribute('aria-pressed', String(playing));
	};
	const b = button(parent, 'Play', () => { playing = !playing; paint(); });
	reduced.addEventListener('change', () => { playing = false; paint(); });
	paint();
	whenVisible(root, (_, dt) => { if (playing && !reduced.matches) step(dt); });
}
