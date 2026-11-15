import * as THREE from 'three';
import { button, figure, readout, slider, whenVisible } from '../../../deep/figure';
import { tex } from '../../../tex';
import { baseColor } from '../fibration';
import { fromLatLon, torusOf } from '../math';

// Figure 3: the tori over circles of latitude. Left, a vertical cut through
// the main view: each torus of revolution meets it in two circles (centre
// ±R, radius r, R² − r² = 1), nested around the fibre over the south pole
// (the unit circle, here the two points ±1) and away from the vertical axis
// (the fibre over the north pole). Right, the same torus in S³ cut open: a
// flat rectangle 2π cos η × 2π sin η on which every fibre is a straight
// diagonal, (α, β) ↦ (α + φ, β − φ).

const W = 1000;
const H = 440;
const LATS = [-75, -60, -45, -30, -15, 0, 15, 30, 45, 60];
const hex = (c: THREE.Color): string => `#${c.getHexString()}`;

export function toriFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 3',
		'Nested tori, and the flat torus inside S³',
		`Write a unit quaternion as a pair of complex numbers ${tex`(a, b)`} with ${tex`|a|^2 + |b|^2 = 1`}. The height of ${tex`h(q)`} on ${tex`S^2`} is ${tex`|a|^2 - |b|^2`}, so a circle of latitude ${tex`\lambda`} lifts to the torus ${tex`|a| = \cos\eta`}, ${tex`|b| = \sin\eta`} with ${tex`\sin\lambda = \cos 2\eta`}. <b>Left:</b> a vertical slice through the main view. Every torus is a torus of revolution about the vertical axis, cut here in two circles of radius ${tex`r = \cot\eta`} centred at ${tex`\pm R`}, ${tex`R = 1/\sin\eta`}. Since ${tex`R^2 - r^2 = 1`} for all of them, they nest around the fibre over the south pole (the unit circle, here the two points ${tex`\pm 1`}) and swell towards the fibre over the north pole (the axis). <b>Right:</b> the same torus inside ${tex`S^3`}, cut open along ${tex`\arg a`} and ${tex`\arg b`}. It is flat, a rectangle of sides ${tex`2\pi\cos\eta`} and ${tex`2\pi\sin\eta`}, and the fibre ${tex`(a e^{i\varphi}, b e^{-i\varphi})`} is a straight diagonal. Every fibre goes once round each way, which is why two fibres on a torus link. At the equator the torus is a square, the Clifford torus, and the projected fibres on it are Villarceau circles.`,
	);
	const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
	svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
	svg.setAttribute('role', 'img');
	svg.setAttribute('aria-label', 'Cross-section of the nested Hopf tori and the flat torus with its fibres');
	fig.body.appendChild(svg);

	const state = { lat: -20, playing: false, dir: 1 };
	const read = readout(fig.controls);

	function draw(): void {
		const lat = (state.lat * Math.PI) / 180;
		const T = torusOf(lat);
		let s = `<defs><clipPath id="hopf-cut"><rect x="16" y="16" width="508" height="${H - 32}" rx="8"/></clipPath></defs>`;

		// --- Left: the cut ----------------------------------------------------------
		const x0 = 270;
		const y0 = H / 2;
		const k = 52; // px per unit
		s += `<rect x="16" y="16" width="508" height="${H - 32}" rx="8" fill="#0b0b10" stroke="#23232d"/>`;
		s += '<g clip-path="url(#hopf-cut)">';
		s += `<line x1="16" y1="${y0}" x2="524" y2="${y0}" stroke="#23232d"/>`;
		for (const L of LATS) {
			const t = torusOf((L * Math.PI) / 180);
			const c = baseColor(new THREE.Vector3(...fromLatLon((L * Math.PI) / 180, 0.6)));
			for (const sgn of [-1, 1]) s += `<circle cx="${x0 + sgn * t.R * k}" cy="${y0}" r="${t.r * k}" fill="none" stroke="${hex(c)}" stroke-opacity="0.45" stroke-width="1.2"/>`;
		}
		const cur = baseColor(new THREE.Vector3(...fromLatLon(lat, 0.6)));
		for (const sgn of [-1, 1]) s += `<circle cx="${x0 + sgn * T.R * k}" cy="${y0}" r="${T.r * k}" fill="${hex(cur)}" fill-opacity="0.08" stroke="${hex(cur)}" stroke-width="3"/>`;
		s += `<line x1="${x0}" y1="16" x2="${x0}" y2="${H - 16}" stroke="#fff" stroke-width="2"/>`;
		for (const sgn of [-1, 1]) s += `<circle cx="${x0 + sgn * k}" cy="${y0}" r="4.5" fill="#fff"/>`;
		s += '</g>';
		// Labels with a dark halo, so they read over the circles
		const halo = 'paint-order="stroke" stroke="#0b0b10" stroke-width="5" stroke-linejoin="round"';
		s += `<text x="${x0 + 8}" y="36" fill="#e4e4ee" font-size="13" ${halo}>fibre over N: the axis</text>`;
		s += `<text x="28" y="${H - 48}" fill="#e4e4ee" font-size="13" ${halo}>white dots ±1: the fibre over S, the unit circle</text>`;
		s += `<text x="28" y="${H - 28}" fill="#8a8a9a" font-size="12" ${halo}>vertical cut through the main view · R = ${T.R.toFixed(2)}, r = ${T.r.toFixed(2)}</text>`;

		// --- Right: the flat torus ----------------------------------------------------
		const box = 380;
		const scale = box / (2 * Math.PI);
		const [fw, fh] = T.flat.map((x) => x * scale);
		const rx = 560 + (box - fw) / 2 + 20;
		const ry = y0 - fh / 2;
		s += `<rect x="${rx}" y="${ry}" width="${fw}" height="${Math.max(fh, 1)}" fill="${hex(cur)}" fill-opacity="0.1" stroke="${hex(cur)}" stroke-width="1.5"/>`;
		const F = 12;
		for (let j = 0; j < F; j++) {
			const a0 = (2 * Math.PI * j) / F;
			const color = baseColor(new THREE.Vector3(...fromLatLon(lat, a0 - Math.PI / 2)));
			let d = '';
			let prev: [number, number] | null = null;
			for (let i = 0; i <= 240; i++) {
				const phi = (2 * Math.PI * i) / 240;
				const al = (((a0 + phi) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
				const be = (((-phi) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
				const X = rx + al * Math.cos(T.eta) * scale;
				const Y = ry + fh - be * Math.sin(T.eta) * scale;
				const jump = prev && (Math.abs(X - prev[0]) > fw / 2 || Math.abs(Y - prev[1]) > fh / 2 + 0.5);
				d += `${!prev || jump ? 'M' : 'L'}${X.toFixed(1)},${Y.toFixed(1)}`;
				prev = [X, Y];
			}
			s += `<path d="${d}" fill="none" stroke="${hex(color)}" stroke-width="${j === 0 ? 3 : 1.6}"/>`;
		}
		s += `<text x="${rx}" y="${ry + Math.max(fh, 1) + 20}" fill="#8a8a9a" font-size="12">arg a →  length 2π cos η = ${T.flat[0].toFixed(2)}</text>`;
		s += `<text x="${rx + fw + 8}" y="${ry + 12}" fill="#8a8a9a" font-size="12">arg b</text>`;
		s += `<text x="${rx + fw + 8}" y="${ry + 28}" fill="#8a8a9a" font-size="12">${T.flat[1].toFixed(2)}</text>`;
		s += `<text x="560" y="34" fill="#e4e4ee" font-size="13">the torus in S³, cut open: fibres are diagonals</text>`;
		svg.innerHTML = s;

		const clifford = Math.abs(state.lat) < 0.5 ? ' · the <b>Clifford torus</b>: a square' : '';
		read.innerHTML = `${tex`\lambda = ${state.lat}^\circ`}, ${tex`\eta = ${((T.eta * 180) / Math.PI).toFixed(1)}^\circ`} · ${tex`R^2 - r^2 = ${(T.R * T.R - T.r * T.r).toFixed(3)}`} · area ${tex`4\pi^2 \sin\eta\cos\eta = ${(T.flat[0] * T.flat[1]).toFixed(2)}`}${clifford}`;
	}

	const latInput = slider(fig.controls, 'latitude', { min: -85, max: 75, step: 1, value: state.lat, format: (x) => `${x}°` }, (x) => {
		state.lat = x;
		draw();
	});
	button(fig.controls, 'equator', () => {
		state.lat = 0;
		latInput.value = '0';
		(latInput.nextElementSibling as HTMLOutputElement).textContent = '0°';
		draw();
	});
	button(fig.controls, 'sweep', (b) => {
		state.playing = !state.playing;
		b.classList.toggle('on', state.playing);
	});
	fig.controls.appendChild(read);

	let acc = 0;
	whenVisible(svg, (_, dt) => {
		if (!state.playing) return;
		acc += dt * 14 * state.dir;
		if (Math.abs(acc) < 1) return;
		state.lat += Math.trunc(acc);
		acc -= Math.trunc(acc);
		if (state.lat >= 75 || state.lat <= -85) {
			state.dir *= -1;
			state.lat = Math.max(-85, Math.min(75, state.lat));
		}
		latInput.value = String(state.lat);
		(latInput.nextElementSibling as HTMLOutputElement).textContent = `${state.lat}°`;
		draw();
	});

	draw();
}
