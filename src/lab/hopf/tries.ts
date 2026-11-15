import * as THREE from 'three';
import { tex } from '../../tex';
import { fromLatLon } from './fibration';
import { torusOf } from './math';
import type { FiberGroup, Stage } from './stage';

// "Try" cards: each runs a short script on the stage (adds and moves fibres,
// highlights, turns the views) with a caption saying what to look at. Any
// real input on the stage, another Try, or the caption's stop button ends the
// running script and leaves the stage as it is.

interface Ctx {
	say(html: string): void;
	wait(seconds: number): Promise<void>;
	tween(seconds: number, f: (t: number) => void, ease?: (t: number) => number): Promise<void>;
}

interface Try {
	title: string;
	text: string;
	run(stage: Stage, ctx: Ctx): Promise<void>;
}

const CANCEL = Symbol('cancel');
const smooth = (t: number): number => t * t * (3 - 2 * t);
const linear = (t: number): number => t;
const rad = THREE.MathUtils.degToRad;
const ll = (latDeg: number, lonDeg: number): THREE.Vector3 => fromLatLon(latDeg, rad(lonDeg));

// n points and a fine path along the circle of latitude
function latitudeRing(latDeg: number, n: number, lon0 = 0): { points: THREE.Vector3[]; path: THREE.Vector3[] } {
	return {
		points: Array.from({ length: n }, (_, i) => ll(latDeg, lon0 + (360 * i) / n)),
		path: Array.from({ length: 180 }, (_, i) => ll(latDeg, lon0 + 2 * i)),
	};
}

const TRIES: Try[] = [
	{
		title: 'One point, one circle',
		text: 'All the rotations that point the z axis at one spot form a circle. Watch it grow as the spot climbs to the north pole.',
		async run(stage, { say, wait, tween }) {
			stage.clear();
			stage.resetView();
			// Longitude 270° faces the viewer in the default views
			const g = stage.add([ll(-30, 270)], { label: 'The one fibre of this Try.' });
			stage.highlight(stage.indexOf(g));
			say(`The highlighted circle is every unit quaternion ${tex`q`} with ${tex`q\,\mathbf k\,\bar q = p`}, for the one point ${tex`p`} on the sphere: all the ways to point a nose at ${tex`p`}, differing by a roll.`);
			await wait(4);
			await tween(7, (t) => {
				const lat = -30 + 117 * t;
				stage.move(g, [ll(lat, 270)]);
				say(`Moving ${tex`p`} north, latitude ${lat.toFixed(0)}°. Its fibre passes closer and closer to ${tex`q = 1`}, the point the projection sends to infinity, so the circle swells.`);
			});
			say(`Near the north pole the fibre is nearly the vertical axis: the fibre over the pole itself is the axis, closed up through the point at infinity.`);
			await wait(3.5);
			await tween(3, (t) => stage.move(g, [ll(87 - 117 * t, 270)]));
		},
	},
	{
		title: 'Any two circles are linked',
		text: 'Two fibres are always linked once, like two rings of a chain, however you move them. Then add more: every pair links.',
		async run(stage, { say, wait, tween }) {
			stage.clear();
			stage.resetView();
			const a = stage.add([ll(-25, 300)], { label: 'Fibre A.' });
			await wait(0.6);
			const b = stage.add([ll(-40, 230)], { label: 'Fibre B, the one that moves.' });
			say('Two points, two fibres, and the circles are linked: neither can be pulled off the other.');
			await wait(3);
			await tween(
				10,
				(t) => {
					const lat = -40 + 48 * Math.sin(2 * Math.PI * 1.5 * t);
					stage.move(b, [ll(lat, 230 + 360 * t)]);
					say(`B wanders over the sphere. Its circle slides, tilts and swells, but never comes off A: they could only separate by crossing, and fibres over different points never meet.`);
				},
				linear,
			);
			const more: FiberGroup[] = [];
			for (const [lat, lon] of [
				[-60, 250],
				[-10, 300],
				[-70, 80],
				[5, 200],
			]) {
				more.push(stage.add([ll(lat, lon)]));
				say(`${2 + more.length} fibres, and every pair of them is linked once. Figure 4 below computes the linking number.`);
				await wait(1);
			}
			void a;
		},
	},
	{
		title: 'A circle of points makes a torus',
		text: 'Lay fibres one by one over a circle of latitude: they fill a torus, each winding once around it both ways.',
		async run(stage, { say, wait }) {
			stage.clear();
			stage.resetView();
			const { points, path } = latitudeRing(-20, 36);
			const g = stage.add(points.slice(0, 1), { path: path.slice(0, 5), label: 'One of the fibres over the circle of latitude −20°.' });
			say('Adding the fibres over a circle of latitude, one point at a time.');
			for (let n = 2; n <= points.length; n++) {
				stage.move(g, points.slice(0, n), path.slice(0, Math.round((n / points.length) * 180)));
				await wait(0.14);
			}
			g.closed = true;
			stage.move(g, points, path);
			say(`Together they fill a torus. No two of them meet, yet each one goes once round the hole and once through it.`);
			await wait(3);
			for (const j of [0, 9, 18, 27]) {
				stage.highlight(stage.indexOf(g, j));
				say(`One fibre on the torus: a circle that winds once each way. Figure 3 cuts the torus open, and there it is a straight diagonal.`);
				await wait(1.6);
			}
			stage.highlight(-1);
		},
	},
	{
		title: 'Slide the torus from pole to pole',
		text: 'Sweep the circle of latitude from the south pole to the north: the torus grows from a thin ring to fill all of space.',
		async run(stage, { say, wait, tween }) {
			stage.clear();
			stage.resetView();
			const start = latitudeRing(-85, 32);
			const g = stage.add(start.points, { path: start.path, closed: true, label: 'A fibre over the sweeping circle of latitude.' });
			await tween(11, (t) => {
				const lat = -85 + 160 * t;
				const ring = latitudeRing(lat, 32, 8 * t);
				stage.move(g, ring.points, ring.path);
				const T = torusOf(rad(lat));
				say(`Latitude ${lat.toFixed(0)}°: a torus of revolution with ${tex`R = ${T.R.toFixed(2)}`}, ${tex`r = ${T.r.toFixed(2)}`}, and always ${tex`R^2 - r^2 = 1`}. Near the south pole it hugs the unit circle (the fibre over S); near the north pole it swallows everything but the axis.`);
			});
			await wait(1);
			stage.clear();
			stage.setPreset('nested tori', { rings: 5, perRing: 24 });
			say(`Several latitudes at once: nested tori around the unit circle, filling space like the layers of an onion.`);
			await wait(3);
		},
	},
	{
		title: 'The Clifford torus',
		text: 'The fibres over the equator: a torus that is flat and square inside S³, wound with Villarceau circles.',
		async run(stage, { say, wait, tween }) {
			stage.clear();
			stage.resetView();
			stage.setPreset('single torus', { latitude: 0, perRing: 40 });
			say(`The fibres over the equator lie on the Clifford torus ${tex`|a| = |b| = 1/\sqrt 2`}. Inside ${tex`S^3`} it is flat, a square of side ${tex`\sqrt 2\,\pi`}, and it splits ${tex`S^3`} into two equal solid tori.`);
			let last = 0;
			await tween(
				9,
				(t) => {
					stage.orbit((t - last) * Math.PI);
					last = t;
				},
				linear,
			);
			for (const j of [0, 10, 20, 30]) {
				stage.highlight(j);
				say(`Each fibre is a Villarceau circle: a plane tangent to the torus at two points cuts it in two such circles, slanted, and they wind once round each way.`);
				await wait(1.6);
			}
			stage.highlight(-1);
		},
	},
	{
		title: 'Circles fill all of space',
		text: 'Add more and more fibres: through every point of space passes exactly one circle, or the axis.',
		async run(stage, { say, wait }) {
			stage.clear();
			stage.resetView();
			for (let r = 1; r <= 10; r++) {
				stage.setPreset('fibonacci', { rings: r, perRing: 20 });
				say(`${r * 20} points spread evenly over ${tex`S^2`}, and their fibres. Through every point of ${tex`\R^3`} passes exactly one of these circles, or the vertical axis, so ${tex`S^3`} is a disjoint union of circles, one per point of ${tex`S^2`}.`);
				await wait(0.7);
			}
			say(`But ${tex`S^3`} is not ${tex`S^2 \times S^1`}: the circles twist around each other and every pair is linked. Locally it looks like a product; globally it does not. It is a nontrivial bundle.`);
			await wait(3);
		},
	},
	{
		title: 'Turn the 3-sphere',
		text: 'A rigid rotation of S³, q ↦ a q b, seen through the projection: circles stay circles but swell near the pole.',
		async run(stage, { say, tween }) {
			stage.clear();
			stage.resetView();
			stage.setPreset('nested tori', { rings: 4, perRing: 20 });
			stage.setRotate(false);
			say(`Every rotation of ${tex`S^3`} is ${tex`q \mapsto a\,q\,b`} with ${tex`a, b`} unit quaternions. Left multiplication carries fibres to fibres, ${tex`a\,q_0 e^{\mathbf k\varphi} = (a q_0)\,e^{\mathbf k\varphi}`}; the right factor does not, and makes the picture tumble through the fourth dimension.`);
			await tween(
				16,
				(t) => {
					stage.setAngle(720 * t);
				},
				linear,
			);
			say(`Nothing about ${tex`S^3`} changed shape; only the projection did. Circles stayed circles throughout, and swelled whenever they passed near ${tex`q = 1`}, the point sent to infinity.`);
		},
	},
	{
		title: 'Follow a slerp',
		text: 'A slerp is a great-circle arc in S³. Follow its point, the fibre through it, and its image on S², an arc of a circle.',
		async run(stage, { say, wait }) {
			stage.clear();
			stage.resetView();
			stage.setPreset('nested tori', { rings: 3, perRing: 16 });
			stage.setTracer(true);
			say(`The white arc is a slerp between two random rotations: an arc of a great circle in ${tex`S^3`}. The white circle is the fibre through its moving point, and the white dot on ${tex`S^2`} is where that rotation points the nose. A slerp is ${tex`q_A\,e^{\mathbf u t}`} for a fixed pure unit quaternion ${tex`\mathbf u`}, so it turns the nose steadily about one fixed axis, and the white path on ${tex`S^2`} is an arc of a circle.`);
			await wait(12);
		},
	},
];

export function mountTries(stage: Stage, host: HTMLElement): void {
	let token = 0;
	let active: HTMLButtonElement | null = null;
	const setActive = (b: HTMLButtonElement | null): void => {
		if (active) {
			active.classList.remove('on');
			active.textContent = '▶ Try';
		}
		active = b;
		if (b) {
			b.classList.add('on');
			b.textContent = '■ Stop';
		}
	};
	const stop = (): void => {
		token++;
		stage.caption(null);
		setActive(null);
	};
	stage.onUser(stop);

	async function start(t: Try, b: HTMLButtonElement): Promise<void> {
		const my = ++token;
		setActive(b);
		const top = stage.root.getBoundingClientRect().top;
		if (top < -40 || top > innerHeight * 0.5) scrollTo({ top: 0, behavior: 'smooth' });

		const check = (): void => {
			if (my !== token) throw CANCEL;
		};
		const ctx: Ctx = {
			say(html) {
				check();
				stage.caption(`<b>${t.title}</b> · ${html}`, stop);
			},
			wait: (seconds) =>
				new Promise((resolve, reject) => {
					setTimeout(() => (my === token ? resolve() : reject(CANCEL)), seconds * 1000);
				}),
			tween: (seconds, f, ease = smooth) =>
				new Promise((resolve, reject) => {
					const t0 = performance.now();
					const step = (now: number): void => {
						if (my !== token) return reject(CANCEL);
						const u = Math.min(1, (now - t0) / (seconds * 1000));
						f(ease(u));
						if (u < 1) requestAnimationFrame(step);
						else resolve();
					};
					requestAnimationFrame(step);
				}),
		};

		try {
			await t.run(stage, ctx);
			if (my !== token) return;
			setActive(null);
			// Leave the last caption up for a moment
			await ctx.wait(6);
			stage.caption(null);
		} catch (error) {
			if (error !== CANCEL) {
				console.error(error);
				if (my === token) stop();
			}
		}
	}

	for (const t of TRIES) {
		const card = document.createElement('article');
		card.className = 'try-card';
		card.innerHTML = `<h3>${t.title}</h3><p>${t.text}</p>`;
		const b = document.createElement('button');
		b.type = 'button';
		b.className = 'try-button';
		b.textContent = '▶ Try';
		b.addEventListener('click', () => {
			if (active === b) stop();
			else void start(t, b);
		});
		card.appendChild(b);
		host.appendChild(card);
	}
}
