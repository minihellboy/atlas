import { makeSet, mulberry32, Repairer, shuffle, type Swap } from '../../scenes/graham/math';
import { smooth, type Thumb } from '../../overview/thumbs/svg';

// Graham's rearrangement conjecture: the walk of partial sums s_j mod p jumps
// around a circle of residues. A random ordering lands twice on some residue
// (red: a zero-sum block, orange); a swap (cyan) repairs it, until all k sums
// are distinct (gold). The repair is the lab demo's heuristic illustration.

const P = 23;
const K = 9;
const WALK = 2.6; // seconds to draw the walk
const SHOW = 0.8; // block shown before the swap
const MORPH = 0.7;
const HOLD = 2.4;

interface Scenario {
	orders: number[][]; // state after 0, 1, … swaps
	sums: Int32Array[];
	swaps: Swap[];
	duration: number;
}

function scenario(seed: number): Scenario {
	const rng = mulberry32(seed);
	for (;;) {
		const A = makeSet(P, K, 'random', rng);
		const rep = new Repairer(shuffle(A.slice(), rng), P);
		if (rep.cost < 1 || rep.cost > 4) continue;
		const orders = [rep.a.slice()];
		const sums = [rep.s.slice()];
		const swaps: Swap[] = [];
		while (!rep.valid && swaps.length < 8) {
			swaps.push(rep.step(rng, 32, true)!);
			orders.push(rep.a.slice());
			sums.push(rep.s.slice());
		}
		if (!rep.valid || swaps.length < 2) continue;
		return { orders, sums, swaps, duration: WALK + swaps.length * (SHOW + MORPH) + HOLD };
	}
}

const hue = (j: number, a = 1, l = 62): string => `hsla(${190 + 115 * (j / (K - 1))} 85% ${l}% / ${a})`;
const sub = (n: number): string => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[+d]);

export const thumb: Thumb = (host) => {
	const canvas = document.createElement('canvas');
	canvas.width = 640;
	canvas.height = 360;
	Object.assign(canvas.style, { width: '100%', height: '100%', display: 'block' });
	host.appendChild(canvas);
	const g = canvas.getContext('2d')!;

	const CX = 176;
	const CY = 186;
	const RAD = 134;
	const ang = (r: number): number => (2 * Math.PI * r) / P - Math.PI / 2;
	const X = (a: number): number => CX + RAD * Math.cos(a);
	const Y = (a: number): number => CY + RAD * Math.sin(a);

	let seed = 3;
	let sc = scenario(seed);
	let start = -1;
	const phi = new Float64Array(K + 1);
	const tmpSums = new Int32Array(K);

	return (time) => {
		if (start < 0) start = time;
		let t = time - start;
		if (t > sc.duration) {
			seed++;
			sc = scenario(seed);
			start = time;
			t = 0;
		}

		// Where are we in the script?
		const nSw = sc.swaps.length;
		let revealed = K;
		let stage = 0; // index into sums before the current morph
		let morph = 0;
		let attack: Swap | null = null;
		let showBlock = false;
		let done = false;
		if (t < WALK) {
			revealed = Math.min(K, Math.floor((t / WALK) * (K + 0.5)));
		} else {
			const u = t - WALK;
			const step = Math.floor(u / (SHOW + MORPH));
			if (step >= nSw) {
				stage = nSw;
				done = true;
			} else {
				stage = step;
				attack = sc.swaps[step];
				const f = u - step * (SHOW + MORPH);
				if (f < SHOW) showBlock = true;
				else morph = smooth(Math.min(1, (f - SHOW) / MORPH));
			}
		}
		const from = sc.sums[stage];
		const to = sc.sums[Math.min(stage + 1, nSw)];
		const order = morph > 0.5 ? sc.orders[Math.min(stage + 1, nSw)] : sc.orders[stage];
		phi[0] = ang(0);
		for (let j = 1; j <= K; j++) {
			const a0 = ang(from[j - 1]);
			let d = ang(to[j - 1]) - a0;
			d = ((d + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
			phi[j] = a0 + d * morph;
			tmpSums[j - 1] = morph > 0.5 ? to[j - 1] : from[j - 1];
		}
		const count = new Int32Array(P);
		for (let q = 0; q < revealed; q++) count[tmpSums[q]]++;

		g.clearRect(0, 0, 640, 360);
		g.lineCap = 'round';

		// Residue ring
		g.strokeStyle = '#2a3350';
		g.lineWidth = 1.5;
		g.beginPath();
		g.arc(CX, CY, RAD, 0, 2 * Math.PI);
		g.stroke();
		g.font = '17px ui-monospace, monospace';
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		for (let r = 0; r < P; r++) {
			const a = ang(r);
			const c = count[r];
			g.fillStyle = c > 1 && !done ? '#ff3b4e' : c === 1 ? (done ? '#ffd36b' : '#6fd8f0') : '#3a4566';
			g.beginPath();
			g.arc(X(a), Y(a), c ? 5 : 3.2, 0, 2 * Math.PI);
			g.fill();
			if (r % 5 === 0) {
				g.fillStyle = r === 0 ? '#e8eaf0' : '#66708c';
				g.fillText(String(r), CX + (RAD + 20) * Math.cos(a), CY + (RAD + 20) * Math.sin(a));
			}
		}

		// Walk chords
		const pulse = 0.55 + 0.45 * Math.sin(time * 9);
		for (let j = 1; j <= revealed; j++) {
			const blk = showBlock && attack && j > attack.i && j <= attack.j;
			const sw = attack && (j === attack.u + 1 || j === attack.v + 1) && !done;
			g.lineWidth = blk || sw ? 5 : 2.6;
			g.strokeStyle = sw ? '#6ff3ff' : blk ? '#ffa23a' : done ? hue(j - 1, 0.95, 66) : hue(j - 1, 0.85);
			if (done) {
				g.shadowColor = '#ffd36b';
				g.shadowBlur = 10;
			}
			g.beginPath();
			g.moveTo(X(phi[j - 1]), Y(phi[j - 1]));
			g.lineTo(X(phi[j]), Y(phi[j]));
			g.stroke();
			g.shadowBlur = 0;
		}
		// Landings
		for (let j = 1; j <= revealed; j++) {
			const bad = count[tmpSums[j - 1]] > 1 && !done;
			g.fillStyle = bad ? `rgba(255,59,78,${0.6 + 0.4 * pulse})` : done ? '#ffe3a0' : hue(j - 1, 1, 70);
			g.beginPath();
			g.arc(X(phi[j]), Y(phi[j]), bad ? 7 + 3 * pulse : 5.5, 0, 2 * Math.PI);
			g.fill();
			if (bad) {
				g.strokeStyle = `rgba(255,59,78,${0.5 * pulse})`;
				g.lineWidth = 2;
				g.beginPath();
				g.arc(X(phi[j]), Y(phi[j]), 15 + 5 * pulse, 0, 2 * Math.PI);
				g.stroke();
			}
		}
		// Start s_0 = 0
		g.strokeStyle = '#ffffff';
		g.lineWidth = 2;
		g.beginPath();
		g.arc(X(phi[0]), Y(phi[0]), 9, 0, 2 * Math.PI);
		g.stroke();

		// Right side: the sequence strip (shown ~400 px wide, so big type)
		const L = 350;
		const cw = 29;
		g.textAlign = 'left';
		g.font = '600 21px ui-monospace, monospace';
		g.fillStyle = '#e8eaf0';
		g.fillText(`mod p = ${P}, k = ${K}`, L, 42);
		g.font = '18px ui-monospace, monospace';
		g.fillStyle = '#8a90a4';
		g.fillText('a', L, 99);
		g.fillText('s', L, 135);
		g.textAlign = 'center';
		g.font = '600 15px ui-monospace, monospace';
		for (let q = 0; q < K; q++) {
			const x = L + 17 + q * cw;
			const j = q + 1;
			const sw = attack && (q === attack.u || q === attack.v) && !done;
			const blk = showBlock && attack && j > attack.i && j <= attack.j;
			g.fillStyle = sw ? '#2bb7c9' : blk ? 'rgba(255,162,58,0.8)' : hue(q, 0.32);
			g.fillRect(x, 84, cw - 3, 30);
			g.fillStyle = '#f0f2f6';
			g.fillText(String(order[q]), x + (cw - 3) / 2, 100);
			if (j <= revealed) {
				const bad = count[tmpSums[q]] > 1 && !done;
				g.fillStyle = bad ? 'rgba(255,59,78,0.9)' : done ? 'rgba(255,211,107,0.45)' : 'rgba(111,243,255,0.18)';
				g.fillRect(x, 120, cw - 3, 30);
				g.fillStyle = '#f0f2f6';
				g.fillText(String(tmpSums[q]), x + (cw - 3) / 2, 136);
			}
		}

		g.textAlign = 'left';
		g.font = '600 20px ui-monospace, monospace';
		let msg: string;
		let color: string;
		if (t < WALK) {
			msg = 'random order';
			color = '#aab0c0';
		} else if (done) {
			msg = 'all sums distinct ✓';
			color = '#ffd36b';
		} else if (showBlock && attack) {
			msg = `a${sub(attack.i + 1)}+…+a${sub(attack.j)} ≡ 0`;
			color = '#ffa23a';
		} else {
			msg = 'repair: swap';
			color = '#6ff3ff';
		}
		g.fillStyle = color;
		g.fillText(msg, L, 196);
		g.font = '18px ui-monospace, monospace';
		g.fillStyle = '#8a90a4';
		g.fillText(`swaps: ${done ? nSw : stage + (morph > 0.5 ? 1 : 0)}`, L, 226);

		g.font = '17px ui-monospace, monospace';
		g.fillStyle = '#6b7590';
		g.fillText('partial sums s_j', L, 300);
		g.fillText('pairwise distinct', L, 324);
	};
};
