import { body3, Climber, ehrhartBound, extremalSimplex, matchedPoints, slack, type Body, type Vec } from '../../scenes/ehrhart/geometry';
import { smooth, view, type Thumb } from '../../overview/thumbs/svg';

// The extremal simplex of Ehrhart's bound (n = 3, volume 32/3) turning among
// the lattice points, while a real hill-climb run (seeded, computed once on
// load) grows a candidate body under the hypothesis "centroid = only interior
// lattice point". The bar compares its exact volume with (n+1)ⁿ/n! = 32/3.

const BOUND = ehrhartBound(3);
const L0 = -2;
const L1 = 3;

interface Frame {
	body: Body;
	boundary: Uint8Array; // per lattice point: 1 if on the candidate's boundary
}

export const thumb: Thumb = (host) => {
	const canvas = document.createElement('canvas');
	canvas.width = 640;
	canvas.height = 360;
	host.appendChild(canvas);
	const g = canvas.getContext('2d')!;
	g.scale(2, 2);

	const lattice: Vec[] = [];
	for (let x = L0; x <= L1; x++) for (let y = L0; y <= L1; y++) for (let z = L0; z <= L1; z++) lattice.push([x, y, z]);

	// One short search run; keep its successive records as keyframes
	const climber = new Climber(3, 1003);
	const frames: Frame[] = [];
	const record = (b: Body): void => {
		const boundary = new Uint8Array(lattice.length);
		lattice.forEach((p, i) => (boundary[i] = Math.abs(slack(b, p)) < 1e-7 ? 1 : 0));
		frames.push({ body: b, boundary });
	};
	record(climber.current);
	for (let i = 0; i < 2500 && climber.restarts === 0 && climber.runBest.volume < 0.985 * BOUND; i++) {
		climber.step();
		if (climber.runBest.volume > frames[frames.length - 1].body.volume * 1.015) record(climber.runBest);
	}
	if (frames[frames.length - 1].body !== climber.runBest && climber.restarts === 0) record(climber.runBest);

	const simplex = extremalSimplex(3);

	const P: number[] = [0, 0, 0];
	const C = 0.5; // rotate about (C, C, C)
	const S = 21;
	const OX = 128, OY = 98;
	const proj = (v: ArrayLike<number>, yaw: number, pitch: number, out: number[]): number[] => {
		view(v[0] - C, v[2] - C, v[1] - C, yaw, pitch, P);
		const persp = 1 / (1 - P[2] * 0.035);
		out[0] = OX + P[0] * S * persp;
		out[1] = OY - P[1] * S * persp;
		out[2] = P[2];
		return out;
	};
	const pts = lattice.map(() => [0, 0, 0]);
	const order = lattice.map((_, i) => i);
	const sv = simplex.map(() => [0, 0, 0]);

	const GROW = 11, HOLD = 3.5, PERIOD = GROW + HOLD;

	return (time) => {
		const yaw = 0.6 + time * 0.25;
		const pitch = 0.42;
		g.clearRect(0, 0, 320, 180);

		// Candidate at this moment
		const cycle = time % PERIOD;
		const pos = Math.min(1, cycle / GROW) * (frames.length - 1);
		const k = Math.min(frames.length - 2, Math.floor(pos));
		const f = frames.length > 1 ? smooth(Math.min(1, pos - k)) : 0;
		const a = frames[Math.max(0, k)];
		const b = frames[Math.min(frames.length - 1, k + 1)];
		const target = f > 0.5 ? b : a;
		const body = body3(matchedPoints(a.body.verts, b.body.verts, f)) ?? a.body;
		const vol = a.body.volume + (b.body.volume - a.body.volume) * f;
		const fade = cycle > PERIOD - 0.6 ? (PERIOD - cycle) / 0.6 : cycle < 0.4 ? cycle / 0.4 : 1;

		// Lattice points, back to front
		lattice.forEach((v, i) => proj(v, yaw, pitch, pts[i]));
		order.sort((i, j) => pts[i][2] - pts[j][2]);
		for (const i of order) {
			const p = pts[i];
			const depth = 0.5 + 0.5 * Math.tanh(p[2] * 0.4);
			const isOrigin = lattice[i][0] === 0 && lattice[i][1] === 0 && lattice[i][2] === 0;
			if (isOrigin) continue;
			if (target.boundary[i] && fade > 0.3) {
				g.fillStyle = `rgba(88,225,255,${0.55 + 0.4 * depth})`;
				g.beginPath();
				g.arc(p[0], p[1], 2.3, 0, 6.283);
				g.fill();
			} else {
				g.fillStyle = `rgba(150,165,200,${0.22 + 0.5 * depth})`;
				g.fillRect(p[0] - 0.8, p[1] - 0.8, 1.6, 1.6);
			}
		}

		// Extremal simplex (gold wireframe)
		simplex.forEach((v, i) => proj(v, yaw, pitch, sv[i]));
		g.strokeStyle = 'rgba(255,194,77,0.75)';
		g.lineWidth = 1;
		g.beginPath();
		for (let i = 0; i < 4; i++)
			for (let j = i + 1; j < 4; j++) {
				g.moveTo(sv[i][0], sv[i][1]);
				g.lineTo(sv[j][0], sv[j][1]);
			}
		g.stroke();

		// Candidate: translucent faces back to front, then edges
		const vp = body.verts.map((v) => proj(v, yaw, pitch, [0, 0, 0]));
		const faces = body.faces
			.map((t) => ({ t, z: (vp[t[0]][2] + vp[t[1]][2] + vp[t[2]][2]) / 3 }))
			.sort((p, q) => p.z - q.z);
		g.globalAlpha = fade;
		for (const { t } of faces) {
			g.fillStyle = 'rgba(88,190,255,0.13)';
			g.beginPath();
			g.moveTo(vp[t[0]][0], vp[t[0]][1]);
			g.lineTo(vp[t[1]][0], vp[t[1]][1]);
			g.lineTo(vp[t[2]][0], vp[t[2]][1]);
			g.closePath();
			g.fill();
		}
		g.strokeStyle = 'rgba(168,238,255,0.9)';
		g.lineWidth = 1.1;
		g.beginPath();
		const nb = body.normals;
		const owner = new Map<number, number>();
		const nv = body.verts.length;
		body.faces.forEach((t, fi) => {
			for (let e = 0; e < 3; e++) owner.set(t[e] * nv + t[(e + 1) % 3], fi);
		});
		body.faces.forEach((t, fi) => {
			for (let e = 0; e < 3; e++) {
				const u = t[e], w = t[(e + 1) % 3];
				if (u > w) continue;
				const o = owner.get(w * nv + u);
				if (o !== undefined && nb[fi][0] * nb[o][0] + nb[fi][1] * nb[o][1] + nb[fi][2] * nb[o][2] > 1 - 1e-7) continue;
				g.moveTo(vp[u][0], vp[u][1]);
				g.lineTo(vp[w][0], vp[w][1]);
			}
		});
		g.stroke();
		g.globalAlpha = 1;

		// The origin: centroid and only interior lattice point
		const o = proj([0, 0, 0], yaw, pitch, [0, 0, 0]);
		const glow = g.createRadialGradient(o[0], o[1], 0, o[0], o[1], 9);
		glow.addColorStop(0, 'rgba(255,194,77,0.9)');
		glow.addColorStop(1, 'rgba(255,194,77,0)');
		g.fillStyle = glow;
		g.fillRect(o[0] - 9, o[1] - 9, 18, 18);
		g.fillStyle = '#ffe2a0';
		g.beginPath();
		g.arc(o[0], o[1], 2.4, 0, 6.283);
		g.fill();

		// Volume bar vs the bound
		const bx = 262, by0 = 36, by1 = 160, bw = 12;
		const vMax = BOUND * 1.12;
		const Y = (v: number): number => by1 - (v / vMax) * (by1 - by0);
		g.fillStyle = '#1a1e2a';
		g.fillRect(bx, by0, bw, by1 - by0);
		const grad = g.createLinearGradient(0, by1, 0, Y(vol));
		grad.addColorStop(0, '#2b6c9a');
		grad.addColorStop(1, '#a8eeff');
		g.fillStyle = grad;
		g.fillRect(bx, Y(vol), bw, by1 - Y(vol));
		g.fillStyle = '#ffc24d';
		g.fillRect(bx - 4, Y(BOUND) - 1, bw + 8, 2);
		g.font = '8.5px ui-monospace, monospace';
		g.textAlign = 'left';
		g.fillStyle = '#9a9aaa';
		g.fillText('n = 3 · centroid = only interior lattice pt', 8, 13);
		g.textAlign = 'center';
		g.fillStyle = '#ffc24d';
		g.fillText('32/3', bx + bw / 2, Y(BOUND) - 5);
		g.fillStyle = '#a8eeff';
		g.fillText(`vol ${vol.toFixed(2)}`, bx + bw / 2, by1 + 12);
	};
};
