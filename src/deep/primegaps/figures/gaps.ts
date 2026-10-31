import { el } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { button, readout } from '../../figure';
import { ink, panel, select, studyFigure } from '../../study';
import { KNOWN_RECORDS, TAIL_BINS, TAIL_STEP, type GapScan } from '../math';
import { axes, curve, fmtInt, legend, polyline, pow10, svgIn } from '../plot';
import type { Job, Reply } from '../worker';

const LIMITS = [1e6, 1e7, 1e8, 1e9, 2e9];
const LIMIT_LABELS = ['10⁶', '10⁷', '10⁸ (default)', '10⁹ (about 10 s)', '2·10⁹ (about 20 s)'];

// Figure 1: the record gaps below a limit, found by a segmented sieve in a
// worker, against log² p (Cramér), log p · log log p and log p; the tail of
// the normalized gaps against e^{−c}; the record table checked against OEIS
export function gapsFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'Every prime up to 10⁸, and the gaps that set records',
		`A segmented sieve of Eratosthenes runs in a background worker and keeps each <b>maximal gap</b>: a gap ${tex`p_{n+1} - p_n`} longer than every gap before it. Left: the records (gold) against the average gap ${tex`\log p`}, the shape ${tex`\log p \log\log p`}, and Cramér's prediction ${tex`\log^2 p`} for the records. Every record found so far sits below ${tex`\log^2 p`}; the largest ratio ${tex`g/\log^2 p`} up to ${tex`4\cdot 10^{18}`} is about 0.92 (Oliveira e Silva, Herzog, Pardi 2014). Right: the fraction of gaps after primes ${tex`p \ge 10^3`} that are at least ${tex`c \log p`}, against ${tex`e^{-c}`}, the exponential law of Cramér's random model; the measured tail is close to it for small ${tex`c`} and falls faster further out at these heights. Below: the records, each checked against OEIS A002386/A005250. The proved lower bounds of this page say nothing at these sizes: their iterated logarithms are below 1.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const left = panel(grid, 'Record gaps');
	const mid = panel(grid, 'Normalized gaps: the tail');
	const right = document.createElement('div');
	right.className = 'pg-below';
	fig.body.appendChild(right);
	const W = 480, H = 330;
	const svgL = svgIn(left, W, H, 'Record prime gaps against p on a log scale');
	const svgM = svgIn(mid, W, H, 'Fraction of gaps at least c log p');
	const table = document.createElement('div');
	table.className = 'pg-table pg-records';
	right.appendChild(table);
	let limit = 1e8;
	let scan: GapScan | null = null;
	let worker: Worker | null = null;
	let running = false;

	function drawLeft(): void {
		svgL.replaceChildren();
		const lim = scan ? Math.max(1e3, scan.limit) : limit;
		const gmax = Math.max(60, Math.log(limit) ** 2 * 1.05);
		const ticks = [10, 100, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9].filter((v) => v <= limit * 1.01);
		const step = gmax > 300 ? 100 : 50;
		const a = axes(svgL, { l: 46, t: 24, w: W - 66, h: H - 70 }, [10, limit], [0, gmax], {
			xlog: true,
			xticks: ticks,
			yticks: Array.from({ length: Math.floor(gmax / step) + 1 }, (_, i) => i * step),
			xfmt: pow10,
			xlabel: 'p',
			ylabel: 'gap',
		});
		curve(a, (p) => Math.log(p) ** 2, 10, limit, { stroke: ink.muted, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }, true);
		curve(a, (p) => Math.log(p) * Math.log(Math.log(p)), 10, limit, { stroke: ink.blue, 'stroke-width': 1.4 }, true);
		curve(a, (p) => Math.log(p), 10, limit, { stroke: ink.green, 'stroke-width': 1.4 }, true);
		if (scan) {
			const recs = scan.records.filter(([p]) => p >= 10);
			const pts: [number, number][] = [];
			recs.forEach(([p, g], i) => {
				pts.push([p, g]);
				pts.push([i + 1 < recs.length ? recs[i + 1][0] : lim, g]);
			});
			polyline(a, pts, { stroke: ink.gold, 'stroke-width': 1.2, 'stroke-opacity': 0.5 });
			for (const [p, g] of recs) el('circle', { cx: a.X(p), cy: a.Y(g), r: 3, fill: ink.gold }, a.g);
			if (scan.limit < limit) el('rect', { x: a.X(lim), y: a.box.t, width: Math.max(0, a.box.l + a.box.w - a.X(lim)), height: a.box.h, fill: '#111117', 'fill-opacity': 0.75 }, a.g);
		}
		legend(svgL, 60, 44, [
			['log² p (Cramér)', ink.muted, '5 4'],
			['log p · log log p', ink.blue],
			['log p (average gap)', ink.green],
			['record gaps', ink.gold],
		]);
	}

	function drawMid(): void {
		svgM.replaceChildren();
		const cmax = 10;
		const a = axes(svgM, { l: 52, t: 24, w: W - 72, h: H - 70 }, [0, cmax], [1e-6, 1], {
			ylog: true,
			xticks: [0, 2, 4, 6, 8, 10],
			yticks: [1e-6, 1e-5, 1e-4, 1e-3, 1e-2, 1e-1, 1],
			yfmt: (v) => (v === 1 ? '1' : pow10(v)),
			xlabel: 'c',
			ylabel: 'fraction of gaps ≥ c·log p',
		});
		curve(a, (c) => Math.exp(-c), 0, cmax, { stroke: ink.muted, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' });
		if (scan && scan.tailTotal > 0) {
			for (let i = 0; i < TAIL_BINS; i++) {
				const c = i * TAIL_STEP, f = scan.tail[i] / scan.tailTotal;
				if (c > cmax || f < 1e-6) continue;
				el('circle', { cx: a.X(c), cy: a.Y(f), r: 2.6, fill: ink.gold }, a.g);
			}
		}
		legend(svgM, W - 180, 44, [
			['e⁻ᶜ (Cramér model)', ink.muted, '5 4'],
			['measured', ink.gold],
		]);
	}

	function drawTable(): void {
		const recs = scan ? scan.records : [];
		const rows = recs.map(([p, g], i) => {
			const known = KNOWN_RECORDS[i];
			const ok = known && known[0] === p && known[1] === g;
			const r = p >= 3 ? g / Math.log(p) ** 2 : NaN;
			return `<tr><td>${fmtInt(p)}</td><td>${g}</td><td>${Number.isFinite(r) ? r.toFixed(3) : '–'}</td><td class="${ok ? 'ok' : 'bad'}">${ok ? '✓' : '✗'}</td></tr>`;
		});
		table.innerHTML = `<table><thead><tr><th>after p</th><th>gap</th><th>g / log² p</th><th>OEIS</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
		table.scrollTop = table.scrollHeight;
	}

	function draw(): void {
		drawLeft();
		drawMid();
		drawTable();
		if (!scan) {
			out.textContent = 'waiting to scan…';
			return;
		}
		const last = scan.records[scan.records.length - 1];
		const matched = scan.records.every(([p, g], i) => KNOWN_RECORDS[i]?.[0] === p && KNOWN_RECORDS[i]?.[1] === g);
		out.textContent = `${running ? 'scanning' : 'scanned'} up to ${fmtInt(scan.limit)}: ${fmtInt(scan.primes)} primes, ${scan.records.length} records, the last a gap of ${last[1]} after ${fmtInt(last[0])}. Largest g/log² p for p ≥ 10³: ${scan.maxCramer.ratio.toFixed(4)} (gap ${scan.maxCramer.gap} after ${fmtInt(scan.maxCramer.p)}). ${matched ? 'All records agree with OEIS.' : 'Mismatch with OEIS!'}`;
	}

	function run(): void {
		worker?.terminate();
		worker = new Worker(new URL('../worker.ts', import.meta.url), { type: 'module' });
		running = true;
		scan = null;
		draw();
		worker.onmessage = (e: MessageEvent<Reply>) => {
			const r = e.data;
			if (r.type !== 'gaps') return;
			scan = r.scan;
			if (r.done) {
				running = false;
				worker?.terminate();
				worker = null;
				runBtn.textContent = 'Scan again';
			}
			draw();
			if (r.done) out.textContent += ` (${(r.ms / 1000).toFixed(2)} s)`;
		};
		worker.postMessage({ type: 'gaps', limit } satisfies Job);
	}

	const sel = select(fig.controls, 'Sieve up to', LIMIT_LABELS, (i) => {
		limit = LIMITS[i];
		run();
	});
	sel.selectedIndex = 2;
	const runBtn = button(fig.controls, 'Scan', () => run());
	const out = readout(fig.controls);
	draw();
	// Start when the figure first scrolls into view
	const io = new IntersectionObserver(([entry]) => {
		if (entry.isIntersecting) {
			io.disconnect();
			run();
		}
	});
	io.observe(fig.root);
}
