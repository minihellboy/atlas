import { createSvg, el, text, type Thumb } from '../../overview/thumbs/svg';

// Paper vs Lean, schematically: each claim in the paper is matched to the Lean
// statement meant to formalize it. Lean checks the right column; whether each
// link is faithful is a human question. Which rows mismatch here is invented.
export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const ROWS = 9;
	const BAD = new Set([3, 6]);
	const y = (i: number): number => 38 + i * 13;
	text(svg, 20, 24, 'paper (PDF)', { 'font-size': 8.5, fill: '#d6d6e0' });
	text(svg, 196, 24, 'Lean', { 'font-size': 8.5, fill: '#d6d6e0' });
	const ok = text(svg, 300, 24, 'build ✓', { 'font-size': 8, fill: '#5fd3a6', 'text-anchor': 'end' });
	ok.setAttribute('opacity', '0.9');
	const widths = [96, 80, 104, 90, 70, 100, 86, 94, 64];
	const left = widths.map((w, i) => el('rect', { x: 20, y: y(i) - 4, width: w, height: 5, rx: 2, fill: '#3a3a48' }, svg));
	const right = widths.map((w, i) => el('rect', { x: 196, y: y(i) - 4, width: (w * 0.9) | 0, height: 5, rx: 2, fill: '#27476d' }, svg));
	const links = widths.map((w, i) => el('line', { x1: 20 + w + 4, y1: y(i) - 1.5, x2: 192, y2: y(i) - 1.5, 'stroke-width': 1, opacity: 0 }, svg));
	const marks = widths.map((_, i) => text(svg, 160, y(i) + 1, '', { 'font-size': 8, 'text-anchor': 'middle' }));
	const status = text(svg, 20, 162, '', { 'font-size': 8.5 });
	text(svg, 20, 175, 'Lean checks the formal statement, not the translation (schematic)', { 'font-size': 7.5, fill: '#5c5c6c' });

	return (time) => {
		const t = time % 9;
		const k = Math.min(ROWS, Math.floor(t * 1.4));
		let bad = 0;
		for (let i = 0; i < ROWS; i++) {
			const seen = i < k;
			const b = BAD.has(i);
			if (seen && b) bad++;
			const c = b ? '#f2c14e' : '#5fd3a6';
			links[i].setAttribute('stroke', c);
			links[i].setAttribute('opacity', seen ? (b ? '1' : '0.45') : i === k ? '0.15' : '0');
			links[i].setAttribute('stroke-dasharray', b ? '3 2' : '');
			marks[i].textContent = seen ? (b ? '≠' : '=') : '';
			marks[i].setAttribute('fill', c);
			left[i].setAttribute('fill', i === k ? '#6a6a7a' : '#3a3a48');
			right[i].setAttribute('fill', seen && b ? '#6a5626' : '#27476d');
		}
		status.textContent = `${k} / ${ROWS} statements compared · ${bad} not faithful`;
		status.setAttribute('fill', bad ? '#f2c14e' : '#9a9aaa');
	};
};
