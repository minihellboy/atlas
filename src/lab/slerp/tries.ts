import { tex } from '../../tex';
import { linear, type Try } from '../tries';
import { PAIRS } from './math';
import type { SlerpStage } from './stage';

const pose = (i: number) => ({ pair: i, a: PAIRS[i].a, b: PAIRS[i].b });

export const TRIES: Try<SlerpStage>[] = [
	{
		title: 'One axis, one speed',
		text: 'Slerp turns the craft about a single fixed axis at a constant rate. Its nose draws an arc of a circle.',
		async run(stage, { say, tween, wait }) {
			stage.resetView();
			stage.set({ ...pose(1), method: 'slerp', shortWay: true, centred: false, compare: true, playing: false, t: 0 });
			say(`Blue is the starting pose, gold the final one. Any two poses differ by one rotation about one axis: the dashed white line.`);
			await wait(4);
			await tween(9, (t) => stage.set({ t }), linear);
			say(`The gold line through the centre is the axis the craft is turning about at this instant. It never left the dashed one, and the green dots in the ball on the right, one per equal step of ${tex`t`}, are evenly spaced.`);
			await wait(2);
			await tween(6, (t) => stage.set({ t: 1 - t }), linear);
		},
	},
	{
		title: 'Euler angles wobble',
		text: 'Interpolate the three Euler angles separately and the craft takes a detour: its axis of rotation wanders.',
		async run(stage, { say, tween, wait }) {
			stage.resetView();
			stage.set({ ...pose(2), method: 'euler', shortWay: true, centred: false, compare: true, playing: false, t: 0 });
			say(`Same two poses as ends, but the three angles (about x, then y, then z) each go linearly. The dashed curves are slerp, for comparison.`);
			await wait(4);
			await tween(11, (t) => stage.set({ t }), linear);
			say(`The gold axis swung around as the craft turned, the nose left the direct arc, and the dots in the ball bunch up: the speed is uneven. These two poses are 75° apart; the Euler path turned the craft through almost 290° to get there. Both are near gimbal lock, where two of the three angles act about nearly the same axis and large changes in them nearly cancel.`);
			await wait(3);
			await tween(6, (t) => stage.set({ t: 1 - t }), linear);
		},
	},
	{
		title: 'Lerp cuts the corner',
		text: 'Averaging the four numbers goes straight through the inside of the sphere. Renormalised, the path is right but the timing is not.',
		async run(stage, { say, tween, wait }) {
			stage.resetView();
			stage.set({ ...pose(4), method: 'lerp', shortWay: true, centred: false, compare: true, playing: false, t: 0 });
			say(`Plain lerp: ${tex`(1-t)\,q_0 + t\,q_1`}. In the middle it is not a unit quaternion any more, and as a linear map it shrinks the craft as well as turning it. Watch ${tex`|q(t)|`} in the readout.`);
			await tween(8, (t) => stage.set({ t }), linear);
			await wait(1.5);
			stage.set({ method: 'nlerp', t: 0 });
			say(`Normalised lerp divides by the length. The poses are now exactly those of slerp, in the same order, but the dots in the ball are sparse in the middle and crowded at the ends: the craft rushes through the middle of the turn.`);
			await tween(8, (t) => stage.set({ t }), linear);
			say(`For poses this far apart, almost a half turn, the middle is about twice as fast as the ends, which is the worst case. For poses a few degrees apart the difference is invisible, which is why games use nlerp between nearby frames.`);
		},
	},
	{
		title: 'q and −q',
		text: 'Two quaternions describe every pose. Pick the wrong one and the craft goes the long way round.',
		async run(stage, { say, tween, wait }) {
			stage.resetView();
			stage.set({ ...pose(3), method: 'slerp', shortWay: false, centred: false, compare: false, playing: false, t: 0 });
			say(`The final pose is a turn of 100°. Its quaternion was stored with the opposite sign, which is the same pose. Interpolating to it as given turns the craft by 260° the other way.`);
			await tween(9, (t) => stage.set({ t }), linear);
			say(`In the ball the path ran out to the surface, a half turn, and came back in at the opposite point: the red dashed jump joins two names for one rotation.`);
			await wait(4);
			stage.set({ shortWay: true, t: 0 });
			say(`Short way on: if ${tex`q_0\cdot q_1 < 0`}, replace ${tex`q_1`} by ${tex`-q_1`}. Same end pose, 100° instead of 260°, and the path stays inside the ball.`);
			await tween(7, (t) => stage.set({ t }), linear);
		},
	},
	{
		title: 'Straight from where you stand',
		text: 'Re-centre the ball of rotations on the starting pose. The slerp path becomes a straight line from the centre.',
		async run(stage, { say, tween, wait }) {
			stage.resetView();
			stage.set({ ...pose(1), method: 'slerp', shortWay: true, centred: false, compare: true, playing: false, t: 0.5 });
			say(`With the identity at the centre of the ball, the path between two general poses is a curve.`);
			await wait(5);
			stage.set({ centred: true });
			say(`Now every rotation is measured from the starting pose: the point drawn is ${tex`q_0^{-1}q`}. The start is at the centre and slerp is the straight segment to the end, covered at constant speed: ${tex`q(t) = q_0\exp\!\big(t\,\log(q_0^{-1}q_1)\big)`}.`);
			await tween(8, (t) => stage.set({ t }), linear);
			await wait(2);
			stage.set({ method: 'euler', t: 0 });
			say(`The Euler path between the same poses, in the same chart, is not straight.`);
			await tween(8, (t) => stage.set({ t }), linear);
		},
	},
];
