import { el } from '../../../overview/thumbs/svg';

// Several SVG panels cut from one wide coordinate system: each gets a viewBox
// window [x, x + w] × [0, h], so drawing code keeps its absolute coordinates.
// Side by side on wide screens (equal heights), stacked when narrow.
export function splitSvg(parent: HTMLElement, h: number, windows: [x: number, w: number][]): SVGSVGElement[] {
	const wrap = document.createElement('div');
	wrap.className = 'split';
	parent.appendChild(wrap);
	return windows.map(([x, w], i) => {
		const panel = document.createElement('div');
		panel.className = 'split-panel';
		panel.style.flex = `${w} 1 ${Math.round(w * 0.72)}px`;
		panel.tabIndex = 0;
		panel.setAttribute('role', 'region');
		panel.setAttribute('aria-label', `Chart panel ${i + 1}; scroll horizontally to read all labels`);
		wrap.appendChild(panel);
		const svg = el('svg', { viewBox: `${x} 0 ${w} ${h}` }, panel);
		return svg;
	});
}
