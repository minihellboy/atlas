import type { Mat, Vec } from '../math';

// Shared helpers for the Spin(4) figures: number formatting, matrices as
// small HTML tables, quaternions and octonions as strings, residual colours

export const fmt = (x: number, d = 3): string => {
	const s = Math.abs(x) < 0.5 * 10 ** -d ? (0).toFixed(d) : x.toFixed(d);
	return s.replace('-', '−');
};
export const deg = (r: number, d = 1): string => `${fmt((r * 180) / Math.PI, d)}°`;
export const sci = (x: number): string => (x === 0 ? '0' : x.toExponential(1).replace('-', '−'));
// A residual is "zero" below 1e-10; the class colours it
export const resClass = (x: number, tol = 1e-10): string => (x < tol ? 'ok' : 'bad');
export const resHtml = (x: number, tol = 1e-10): string => `<b class="${resClass(x, tol)}">${sci(x)}</b>`;

const UNITS = ['', 'i', 'j', 'k'];
export function quatStr(q: Vec, d = 3): string {
	let s = fmt(q[0], d);
	for (let k = 1; k < 4; k++) s += `${q[k] < 0 && fmt(q[k], d) !== fmt(0, d) ? ' − ' : ' + '}${fmt(Math.abs(q[k]), d)}${UNITS[k]}`;
	return s;
}
// Short form for halves: (1 − i + j + k)/2
export function halfQuatStr(q: Vec): string {
	const t = q.map((x) => Math.round(2 * x));
	let s = '';
	t.forEach((c, k) => {
		if (!c) return;
		const sign = c < 0 ? '−' : s ? '+' : '';
		const mag = Math.abs(c) === 1 ? (k ? '' : '1') : String(Math.abs(c));
		s += `${s ? ` ${sign} ` : sign}${mag}${UNITS[k]}`;
	});
	return `(${s})/2`;
}

// A matrix as a compact table; entries coloured by sign and size
export function matHtml(M: Mat, opts: { d?: number; cls?: string; label?: string; heat?: boolean } = {}): string {
	const d = opts.d ?? 2;
	const rows = M.map(
		(r) =>
			`<tr>${r
				.map((x) => {
					const a = Math.min(1, Math.abs(x));
					const bg = opts.heat && Math.abs(x) > 1e-9 ? `background:${x > 0 ? `rgba(242,193,78,${0.12 + 0.5 * a})` : `rgba(111,179,242,${0.12 + 0.5 * a})`}` : '';
					return `<td style="${bg}">${fmt(x, d)}</td>`;
				})
				.join('')}</tr>`,
	);
	return `<div class="spin-mat ${opts.cls ?? ''}">${opts.label ? `<div class="spin-mat-label">${opts.label}</div>` : ''}<table>${rows.join('')}</table></div>`;
}

// 8 × 8 heat grid as an inline SVG (entries in [−1, 1])
export function heatSvg(M: Mat, label: string, cell = 22): string {
	const n = M.length;
	const W = n * cell + 2, H = n * cell + 22;
	let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}"><text x="${W / 2}" y="15" text-anchor="middle" font-size="16" fill="#e4e4ee" font-family="ui-monospace, monospace">${label}</text>`;
	M.forEach((r, i) =>
		r.forEach((x, j) => {
			const a = Math.min(1, Math.abs(x));
			const fill = Math.abs(x) < 1e-9 ? '#181822' : x > 0 ? `rgba(242,193,78,${0.15 + 0.85 * a})` : `rgba(111,179,242,${0.15 + 0.85 * a})`;
			s += `<rect x="${1 + j * cell}" y="${20 + i * cell}" width="${cell - 2}" height="${cell - 2}" rx="2" fill="${fill}"><title>${label}[${i}][${j}] = ${fmt(x, 4)}</title></rect>`;
		}),
	);
	return `${s}</svg>`;
}

const OCT = ['1', 'e₁', 'e₂', 'e₃', 'e₄', 'e₅', 'e₆', 'e₇'];
export function octStr(x: Vec, d = 2): string {
	const parts = x.flatMap((t, k) => (Math.abs(t) < 0.5 * 10 ** -d ? [] : [`${t < 0 ? '−' : '+'}${fmt(Math.abs(t), d)}${k ? OCT[k] : ''}`]));
	if (!parts.length) return '0';
	const s = parts.join(' ');
	return s.startsWith('+') ? s.slice(1) : s;
}
