import { createSvg, el, text, type Thumb } from '../../overview/thumbs/svg';

// A rotor in a plane: the vector turns through θ while the rotor
// R = cos θ/2 − B sin θ/2 turns through θ/2 on its own circle, so a full
// turn of the vector leaves R = −1 and only two turns bring it back to +1.
export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const cx = 92, cy = 96, rx = 70, ry = 30;
	el('ellipse', { cx, cy, rx, ry, fill: 'rgba(242,193,78,0.10)', stroke: '#f2c14e', 'stroke-width': 1.2 }, svg);
	text(svg, cx - 66, cy - ry - 8, 'B (a plane)', { 'font-size': 9, fill: '#f2c14e' });
	const v = el('line', { x1: cx, y1: cy, stroke: '#5fd3a6', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, svg);
	const tip = el('circle', { r: 3, fill: '#5fd3a6' }, svg);
	const DX = 248, DY = 84, DR = 42;
	el('circle', { cx: DX, cy: DY, r: DR, fill: 'none', stroke: '#3a3a4c', 'stroke-width': 1.2 }, svg);
	text(svg, DX + DR + 4, DY + 3, '+1', { 'font-size': 9, fill: '#5fd3a6' });
	text(svg, DX - DR - 16, DY + 3, '−1', { 'font-size': 9, fill: '#f07a6e' });
	text(svg, DX - 30, 22, 'rotor R', { 'font-size': 10, fill: '#e4e4ee' });
	const r = el('circle', { r: 4.5, fill: '#e4e4ee' }, svg);
	const t1 = text(svg, 14, 160, '', { 'font-size': 10, fill: '#e4e4ee' });
	const t2 = text(svg, 196, 160, '', { 'font-size': 10, fill: '#e4e4ee' });
	return (time) => {
		const th = (time * 0.9) % (4 * Math.PI);
		const x = cx + rx * 0.92 * Math.cos(th), y = cy - ry * 0.92 * Math.sin(th);
		v.setAttribute('x2', x.toFixed(1));
		v.setAttribute('y2', y.toFixed(1));
		tip.setAttribute('cx', x.toFixed(1));
		tip.setAttribute('cy', y.toFixed(1));
		r.setAttribute('cx', (DX + DR * Math.cos(th / 2)).toFixed(1));
		r.setAttribute('cy', (DY - DR * Math.sin(th / 2)).toFixed(1));
		const deg = (th * 180) / Math.PI;
		t1.textContent = `θ = ${deg.toFixed(0)}°`;
		const c = Math.cos(th / 2);
		t2.textContent = `cos θ/2 = ${c.toFixed(2).replace('-', '−')}`;
		r.setAttribute('fill', c < -0.98 ? '#f07a6e' : c > 0.98 ? '#5fd3a6' : '#e4e4ee');
	};
};
