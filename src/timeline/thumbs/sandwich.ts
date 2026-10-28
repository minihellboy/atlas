import type { Thumb } from '../../overview/thumbs/svg';
import { sampleSandwich, type Sandwich } from '../../scenes/sandwich/sandwich';

// Three tilted layers G(n,p₁) ⊆ H ⊆ G(n,p₂) on the same n vertices. Pairs are
// revealed in order of their uniform label: a pair below p₁ lands in all three
// layers, one in [p₁, p₂) in the top bread and maybe the cheese. The cheese is
// a verified d-regular graph between the two binomial layers (see the demo for
// what is exact). Right: the degree histograms, binomial spreads vs a spike at d.

const CW = 640;
const CH = 360;
const COLORS = ['#4fc3f7', '#ffc93c', '#ff6f91'];
const RGB = [
	[79, 195, 247],
	[255, 201, 60],
	[255, 111, 145],
];
const SWEEP = 7;
const PERIOD = 10.5;

export const thumb: Thumb = (host) => {
	const canvas = document.createElement('canvas');
	canvas.width = CW;
	canvas.height = CH;
	Object.assign(canvas.style, { width: '100%', height: '100%', display: 'block' });
	host.appendChild(canvas);
	const g = canvas.getContext('2d')!;

	// First seed whose sandwich exists (deterministic)
	const n = 28;
	const d = 8;
	let S: Sandwich = sampleSandwich(n, d, 0.65, 1);
	for (let seed = 2; S.status !== 'ok' && seed < 200; seed++) S = sampleSandwich(n, d, 0.65, seed);
	const { m, m1, eu, ev, inH, label } = S;
	const tEnd = S.p2 * 1.02;

	const cx = 205;
	const rx = 150;
	const ry = 40;
	const cy = [282, 182, 82]; // bottom, middle, top
	const px = new Float32Array(n);
	const py = new Float32Array(n);
	const deg = [new Int32Array(n), new Int32Array(n), new Int32Array(n)];

	return (time) => {
		const phase = time % PERIOD;
		const thr = Math.min(1, phase / SWEEP) * tEnd;
		const fade = phase > PERIOD - 0.6 ? (PERIOD - phase) / 0.6 : 1;
		// Revealed prefix of the label-sorted G₂ edges
		let r = 0;
		while (r < m && label[r] < thr) r++;

		g.fillStyle = '#0d0d12';
		g.fillRect(0, 0, CW, CH);

		const rot = time * 0.12;
		for (let v = 0; v < n; v++) {
			const a = (v / n) * Math.PI * 2 + rot;
			px[v] = cx + rx * Math.cos(a);
			py[v] = ry * Math.sin(a);
		}

		// Plates and vertical threads
		for (let L = 0; L < 3; L++) {
			const [R, G, B] = RGB[L];
			g.beginPath();
			g.ellipse(cx, cy[L], rx + 12, ry + 6, 0, 0, Math.PI * 2);
			g.fillStyle = `rgba(${R},${G},${B},${L === 1 ? 0.07 : 0.045})`;
			g.fill();
			g.strokeStyle = `rgba(${R},${G},${B},0.35)`;
			g.lineWidth = 1;
			g.stroke();
		}
		g.strokeStyle = 'rgba(140,148,170,0.16)';
		g.beginPath();
		for (let v = 0; v < n; v++) {
			g.moveTo(px[v], cy[2] + py[v]);
			g.lineTo(px[v], cy[0] + py[v]);
		}
		g.stroke();

		// Edges, layer by layer (bottom first so the top bread is drawn last)
		for (let L = 0; L < 3; L++) deg[L].fill(0);
		const flashN = 6;
		for (let L = 0; L < 3; L++) {
			const [R, G, B] = RGB[L];
			const y0 = cy[L];
			const dd = deg[L];
			if (L === 1) {
				// Glow underlay for the regular layer
				g.strokeStyle = `rgba(255,201,60,${0.1 * fade})`;
				g.lineWidth = 5;
				g.beginPath();
				for (let k = 0; k < r; k++) {
					if (!inH[k]) continue;
					g.moveTo(px[eu[k]], y0 + py[eu[k]]);
					g.lineTo(px[ev[k]], y0 + py[ev[k]]);
				}
				g.stroke();
			}
			g.strokeStyle = `rgba(${R},${G},${B},${(L === 1 ? 0.7 : 0.42) * fade})`;
			g.lineWidth = L === 1 ? 1.4 : 1;
			g.beginPath();
			for (let k = 0; k < r; k++) {
				if ((L === 0 && k >= m1) || (L === 1 && !inH[k])) continue;
				dd[eu[k]]++;
				dd[ev[k]]++;
				g.moveTo(px[eu[k]], y0 + py[eu[k]]);
				g.lineTo(px[ev[k]], y0 + py[ev[k]]);
			}
			g.stroke();
		}
		// Freshly revealed pairs flash in every layer they belong to
		if (thr < tEnd) {
			for (let k = Math.max(0, r - flashN); k < r; k++) {
				const f = 1 - (r - 1 - k) / flashN;
				g.lineWidth = 2.6;
				for (let L = 0; L < 3; L++) {
					if ((L === 0 && k >= m1) || (L === 1 && !inH[k])) continue;
					g.strokeStyle = `rgba(255,255,240,${0.85 * f})`;
					g.beginPath();
					g.moveTo(px[eu[k]], cy[L] + py[eu[k]]);
					g.lineTo(px[ev[k]], cy[L] + py[ev[k]]);
					g.stroke();
				}
			}
		}
		// Vertices; cheese vertices flare once they reach degree d
		for (let L = 0; L < 3; L++) {
			const [R, G, B] = RGB[L];
			for (let v = 0; v < n; v++) {
				const full = L === 1 && deg[1][v] === d;
				const t = Math.min(1, deg[L][v] / d);
				g.fillStyle = full ? '#fff6d0' : `rgba(${R},${G},${B},${0.35 + 0.65 * t})`;
				g.beginPath();
				g.arc(px[v], cy[L] + py[v], full ? 4.2 : 3, 0, Math.PI * 2);
				g.fill();
			}
		}

		// Degree histogram panel
		const hx = 400;
		const hw = 220;
		const hy = 300;
		const hh = 170;
		const kMax = 24;
		const bw = hw / (kMax + 1);
		const X = (k: number): number => hx + (k + 0.5) * bw;
		g.strokeStyle = '#2a2d3a';
		g.lineWidth = 1;
		g.beginPath();
		g.moveTo(hx, hy + 0.5);
		g.lineTo(hx + hw, hy + 0.5);
		g.stroke();
		const yMax = 9;
		for (const L of [0, 2, 1]) {
			const counts = new Int32Array(n);
			for (const x of deg[L]) counts[x]++;
			g.fillStyle = L === 1 ? COLORS[1] : COLORS[L] + '99';
			for (let k = 0; k <= kMax; k++) {
				if (!counts[k]) continue;
				const h = (Math.min(counts[k], yMax) / yMax) * hh;
				const w = L === 1 ? bw * 0.5 : bw * 0.85;
				g.fillRect(X(k) - w / 2, hy - h, w, h);
			}
			if (L === 1 && counts[d] > yMax) {
				g.font = '15px ui-monospace, monospace';
				g.textAlign = 'left';
				g.fillText(`▲ ${counts[d]}`, X(d) + 6, hy - hh + 12);
			}
		}
		g.font = '15px ui-monospace, monospace';
		g.textAlign = 'center';
		g.fillStyle = '#8a8fa0';
		g.fillText('d', X(d), hy + 18);
		g.fillText('degree', hx + hw / 2 + 50, hy + 18);

		// Labels
		g.textAlign = 'left';
		// G(n,p₁) ⊆ G_{n,d} ⊆ G(n,p₂), one coloured token at a time
		let x = 394;
		const tok = (str: string, color: string, size: number, dy = 0): void => {
			g.font = `${size}px ui-monospace, monospace`;
			g.fillStyle = color;
			g.fillText(str, x, 34 + dy);
			x += g.measureText(str).width;
		};
		tok('G(n,p₁)', COLORS[0], 15);
		tok(' ⊆ ', '#6d7180', 15);
		tok('G', COLORS[1], 15);
		tok('n,d', COLORS[1], 11, 4);
		tok(' ⊆ ', '#6d7180', 15);
		tok('G(n,p₂)', COLORS[2], 15);
		g.fillStyle = '#6d7180';
		g.font = '14px ui-monospace, monospace';
		g.fillText(`reveal pairs with U < ${thr.toFixed(3)}`, 394, 58);
		g.fillText(`n=${n}  d=${d}`, 14, 346);
	};
};
