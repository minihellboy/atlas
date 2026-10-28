// Small helpers for the animated overview thumbnails. Every thumbnail draws
// into a 320×180 viewBox and returns an update(time) function.

export const W = 320;
export const H = 180;
const NS = 'http://www.w3.org/2000/svg';

export type Thumb = (host: HTMLElement) => (time: number) => void;

type Attrs = Record<string, string | number>;

export function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs = {}, parent?: Element): SVGElementTagNameMap[K] {
	const node = document.createElementNS(NS, tag);
	for (const key in attrs) node.setAttribute(key, String(attrs[key]));
	parent?.appendChild(node);
	return node;
}

export function createSvg(host: HTMLElement): SVGSVGElement {
	return el('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid meet' }, host);
}

export function text(parent: Element, x: number, y: number, content: string, attrs: Attrs = {}): SVGTextElement {
	const node = el('text', { x, y, fill: '#9a9aaa', 'font-size': 9, 'font-family': 'ui-monospace, monospace', ...attrs }, parent);
	node.textContent = content;
	return node;
}

export const hsl = (h: number, s: number, l: number, a = 1): string =>
	`hsla(${(((h % 1) + 1) % 1) * 360} ${s * 100}% ${l * 100}% / ${a})`;

// Polyline path from flat [x0, y0, x1, y1, ...]; NaN entries break the line
export function pathD(xy: ArrayLike<number>, closed = false): string {
	let d = '';
	let pen = false;
	for (let i = 0; i < xy.length; i += 2) {
		const x = xy[i];
		const y = xy[i + 1];
		if (Number.isNaN(x)) {
			pen = false;
			continue;
		}
		d += `${pen ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
		pen = true;
	}
	return closed && d ? d + 'Z' : d;
}

// Rotate about y (yaw) then x (pitch); returns [x, y, depth] with depth > 0 towards the viewer
export function view(x: number, y: number, z: number, yaw: number, pitch: number, out: number[]): number[] {
	const cy = Math.cos(yaw), sy = Math.sin(yaw);
	const x1 = cy * x + sy * z;
	const z1 = -sy * x + cy * z;
	const cp = Math.cos(pitch), sp = Math.sin(pitch);
	out[0] = x1;
	out[1] = cp * y - sp * z1;
	out[2] = sp * y + cp * z1;
	return out;
}

// Ping-pong 0 -> 1 -> 0 with eased ends, period in seconds
export const pingPong = (time: number, period: number): number => 0.5 - 0.5 * Math.cos((2 * Math.PI * time) / period);

export const smooth = (x: number): number => x * x * (3 - 2 * x);
