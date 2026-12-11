import { button, readout } from '../../figure';
import { select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { build2026, check, CYCLIC_ORDERS, entry, flip, slot, type Matrix } from '../math';

// generator used in block (I, J) of the Goethals–Seidel array
const BLOCK = [[0, 1, 2, 3], [1, 0, 3, 2], [2, 3, 0, 1], [3, 2, 1, 0]];
const TINT: [number, number, number][] = [[111, 179, 242], [95, 211, 166], [240, 122, 110], [180, 140, 242]];
const GOLD: [number, number, number] = [242, 193, 78];

// Figure 4: one of the 2026 matrices, rebuilt from the published signs and
// checked in the browser: every pair of rows, in exact integer arithmetic
export function matrixFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 4',
		'The matrix of order 668, rebuilt and checked here',
		`Each pixel is one entry: coloured for ${tex`+1`}, dark for ${tex`-1`}. The page cuts four sequences of 166 signs out of the published string, forms the four circulant blocks ${tex`A, B, C, D`} (blue, green, red, violet), arranges them in the Goethals–Seidel array, adds the border of width 4 (gold), and then computes the inner product of every pair of rows. All ${tex`\binom{668}{2} = 222{,}778`} of them must be zero, and they are. Nothing here trusts the announcement: a Hadamard matrix is its own certificate, and checking one is a matrix multiplication. <i>Flip one entry</i> changes a single sign out of 446,224 and runs the check again; 667 row pairs then fail. The other orders are the remaining eight whose generators live on a cyclic group.`,
	);
	const wrap = document.createElement('div');
	wrap.className = 'had-matrix';
	const canvas = document.createElement('canvas');
	canvas.setAttribute('role', 'img');
	const stats = document.createElement('div');
	stats.className = 'had-stats';
	wrap.append(canvas, stats);
	fig.body.appendChild(wrap);
	const out = readout(fig.controls);
	let order = 668;
	let M: Matrix = build2026(order);
	let flipped: [number, number] | null = null;

	function paint(): void {
		const n = M.n, s = slot(order), b = s.border, v = s.signs / 4;
		canvas.width = canvas.height = n;
		canvas.setAttribute('aria-label', `Hadamard matrix of order ${n}`);
		const ctx = canvas.getContext('2d')!;
		const image = ctx.createImageData(n, n);
		for (let i = 0; i < n; i++)
			for (let j = 0; j < n; j++) {
				const border = i < b || j < b;
				const [r, g, bl] = border ? GOLD : TINT[BLOCK[Math.floor((i - b) / v)][Math.floor((j - b) / v)]];
				const plus = entry(M, i, j) > 0, o = 4 * (i * n + j);
				image.data[o] = plus ? r : 22;
				image.data[o + 1] = plus ? g : 22;
				image.data[o + 2] = plus ? bl : 30;
				image.data[o + 3] = 255;
			}
		if (flipped) {
			// mark the altered entry so it can be found
			const [fi, fj] = flipped;
			for (let k = -6; k <= 6; k++) for (const [y, x] of [[fi + k, fj], [fi, fj + k]]) if (y >= 0 && x >= 0 && y < n && x < n && k !== 0) image.data.set([255, 255, 255, 255], 4 * (y * n + x));
		}
		ctx.putImageData(image, 0, 0);
	}

	function verify(): void {
		const t0 = performance.now();
		const result = check(M);
		const ms = performance.now() - t0;
		const s = slot(order);
		const row = (label: string, value: string, cls = ''): string => `<tr><th>${label}</th><td class="${cls}">${value}</td></tr>`;
		stats.innerHTML = `<table>
			${row('order', `${M.n} = 4·${s.signs / 4} + ${s.border}`)}
			${row('generators', `4 sequences of ${s.signs / 4} signs`)}
			${row('entries', (M.n * M.n).toLocaleString('en'))}
			${row('row pairs checked', result.pairs.toLocaleString('en'))}
			${row('pairs not orthogonal', result.bad.toLocaleString('en'), result.bad ? 'bad' : 'ok')}
			${row('largest inner product off the diagonal', String(result.worst), result.bad ? 'bad' : 'ok')}
			${row('time', `${ms.toFixed(0)} ms`)}
		</table>
		<p class="${result.hadamard ? 'ok' : 'bad'}"><b>${result.hadamard ? `✓ H·Hᵀ = ${M.n}·I: a Hadamard matrix` : '✗ not a Hadamard matrix'}</b></p>`;
		out.textContent = flipped
			? `entry (${flipped[0] + 1}, ${flipped[1] + 1}) flipped: row ${flipped[0] + 1} now has inner product ±2 with each of the other ${M.n - 1} rows`
			: `rebuilt from signs ${s.offset + 1} to ${s.offset + s.signs} of the 23,828 published`;
	}

	function load(): void {
		M = build2026(order);
		flipped = null;
		paint();
		verify();
	}
	select(fig.controls, 'order', CYCLIC_ORDERS.map(String), (i) => {
		order = CYCLIC_ORDERS[i];
		load();
	});
	button(fig.controls, 'Flip one entry', () => {
		if (flipped) flip(M, flipped[0], flipped[1]);
		flipped = [Math.floor(Math.random() * M.n), Math.floor(Math.random() * M.n)];
		flip(M, flipped[0], flipped[1]);
		paint();
		verify();
	});
	button(fig.controls, 'Restore', load);
	load();
}
