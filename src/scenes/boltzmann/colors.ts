// Speed colour map shared by the lab demo and the timeline thumbnail:
// u = speed / v_rms / S_MAX in [0, 1], deep blue → blue → teal → gold → ember → white

const STOPS: [number, number, number, number][] = [
	[0.0, 0.1, 0.13, 0.42],
	[0.22, 0.16, 0.42, 0.85],
	[0.42, 0.3, 0.8, 0.82],
	[0.6, 0.95, 0.78, 0.32],
	[0.8, 0.94, 0.42, 0.22],
	[1.0, 1.0, 0.92, 0.85],
];

export const S_MAX = 2.0; // speeds ≥ 2 v_rms get the top colour

export const LUT = new Float32Array(256 * 3);
for (let k = 0; k < 256; k++) {
	const u = k / 255;
	let j = 0;
	while (j < STOPS.length - 2 && u > STOPS[j + 1][0]) j++;
	const [u0, r0, g0, b0] = STOPS[j];
	const [u1, r1, g1, b1] = STOPS[j + 1];
	const f = Math.min(1, Math.max(0, (u - u0) / (u1 - u0)));
	LUT[3 * k] = r0 + (r1 - r0) * f;
	LUT[3 * k + 1] = g0 + (g1 - g0) * f;
	LUT[3 * k + 2] = b0 + (b1 - b0) * f;
}

// s = speed / v_rms
export const lutIndex = (s: number): number => Math.min(255, Math.max(0, Math.round((s / S_MAX) * 255)));

const CSS: string[] = [];
for (let k = 0; k < 256; k++) CSS.push(`rgb(${(LUT[3 * k] * 255) | 0},${(LUT[3 * k + 1] * 255) | 0},${(LUT[3 * k + 2] * 255) | 0})`);
export const cssColor = (s: number): string => CSS[lutIndex(s)];
