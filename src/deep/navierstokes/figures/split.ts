import { el } from '../../../overview/thumbs/svg';

// Several SVG panels cut from one wide coordinate system: each gets a viewBox
// window [x, x + w] × [0, h], so drawing code keeps its absolute coordinates.
// Side by side on wide screens (equal heights), stacked when narrow.
export function splitSvg(parent: HTMLElement, h: number, windows: [x: number, w: number][]): SVGSVGElement[] {
	const wrap = document.createElement('div');
	wrap.className = 'split';
	parent.appendChild(wrap);
	return windows.map(([x, w]) => {
		const svg = el('svg', { viewBox: `${x} 0 ${w} ${h}` }, wrap);
		svg.style.flex = `${w} 1 ${Math.round(w * 0.72)}px`;
		return svg;
	});
}
