import { tex } from '../../tex';
import { loopFigure, spinorFigure } from '../figures/belt';
import { C, deep, lab, type LabPage } from '../content';

export const page: LabPage = {
	lede: `a belt is a path ${tex`F : [0, 1] \to S^3`} of orientations; it can be untwisted exactly when it ends at ${tex`+1`}`,
	tag: `<b>The belt</b> from the fixed plate to the cube, and its path in the ball of rotations (inset)`,
	legend: [
		['#8a8f99', `The <b>plate</b> is fixed. The belt leaves it with orientation ${tex`F(0) = 1`}.`],
		['#3d78c4', `The <b>belt</b>. At distance ${tex`u`} along it, its cross-section is turned by the unit quaternion ${tex`F(u)`}.`],
		['#e0524d', `The <b>cube</b> is glued to the far end, with orientation ${tex`F(1)`}. When it is back as it started, ${tex`F(1) = \pm 1`}.`],
		['#5a6aa0', `Inset, the <b>rotation ball</b>: a rotation by angle ${tex`\theta`} about the axis ${tex`n`} is the point ${tex`\theta n`}. Its radius is ${tex`\pi`}, and opposite points of its surface are the same rotation.`],
		[C.white, `White dots come in <b>antipodal pairs</b>: places where the belt's path leaves the ball on one side and re-enters on the other.`],
	],
	controls: `<b>mode</b> chooses one full turn or two. <b>phase</b> scrubs the whole story by hand: first the cube is turned, then the belt is moved around it while the cube keeps its orientation. The readouts give ${tex`F(1)`} and the number of boundary crossings.`,
	tries: [
		{
			title: 'Two turns come undone',
			text: 'Turn the cube through 720°, then pass the belt around it. The twist disappears and the cube never rotates.',
			async run(stage, { say, tween, wait }) {
				const scene = await stage.lab();
				scene.set('play', false);
				scene.set('mode', '720°');
				scene.set('phase', 0);
				say(`The cube turns twice about the belt's axis. Each turn adds a full twist to the belt. Watch the inset: the path runs out to the surface of the ball, jumps to the opposite point, and comes back to the centre, twice.`);
				await tween(9, (t) => scene.set('phase', 0.46 * t, false));
				say(`Two turns: ${tex`F(1) = +1`}. The path of orientations is now a closed loop on the 3-sphere, and a loop on a sphere can be slid off it.`);
				await wait(3);
				await tween(12, (t) => scene.set('phase', 0.47 + 0.48 * t, false));
				say(`The belt is flat again. The cube did not rotate at any moment of the second half; only the belt moved, over and around it.`);
			},
		},
		{
			title: 'One turn does not',
			text: 'After a single 360° turn the belt can be moved every which way. The twist never goes away.',
			async run(stage, { say, tween, wait }) {
				const scene = await stage.lab();
				scene.set('play', false);
				scene.set('mode', '360°');
				scene.set('phase', 0);
				say(`One turn. The cube looks exactly as it did at the start, but ${tex`F(1) = -1`}: the path on the 3-sphere runs from the north pole to the south pole.`);
				await tween(7, (t) => scene.set('phase', 0.34 * t, false));
				await wait(2.5);
				say(`Now the twist axis is tilted and swung around a cone. The belt moves a great deal, but its path still runs from ${tex`1`} to ${tex`-1`}, and a path between two different points cannot shrink to a point while its ends stay where they are.`);
				await tween(12, (t) => scene.set('phase', 0.35 + 0.43 * t, false));
				say(`Still one full twist. The only way to remove it is to turn the cube back.`);
				await wait(3);
				await tween(5, (t) => scene.set('phase', 0.8 + 0.2 * t, false));
			},
		},
		{
			title: 'Count the crossings',
			text: 'In the ball of rotations the two cases differ by a parity: how often the path passes through the surface.',
			async run(stage, { say, tween, wait }) {
				const scene = await stage.lab();
				scene.set('play', false);
				scene.set('show rotation ball', true);
				scene.set('mode', '360°');
				say(`One turn: the path goes from the centre to the surface (a half turn), reappears at the opposite point, and returns. It crosses the surface <b>once</b>.`);
				await tween(6, (t) => scene.set('phase', 0.34 * t, false));
				await wait(3);
				scene.set('mode', '720°');
				say(`Two turns: it crosses <b>twice</b>. Deforming a path can create or cancel crossings only in pairs, so the number of crossings is even or odd for good. Even paths can be shrunk; odd ones cannot.`);
				await tween(8, (t) => scene.set('phase', 0.46 * t, false));
				await wait(2);
				await tween(10, (t) => scene.set('phase', 0.47 + 0.48 * t, false));
				say(`As the belt untwists, the two crossings move together and cancel.`);
			},
		},
	],
	notes: [
		['What you are looking at', `
			<p>Hold one end of a belt still and turn the buckle end once about the belt's length. The belt has a twist that no amount of moving it around will remove, as long as the buckle keeps pointing the way it does. Turn the buckle a second time, the same way. Now the belt can be untwisted: pass it once around the buckle. This is Dirac's belt trick, and the same thing as the waiter's trick of turning a plate twice on an upturned hand.</p>
			<p>The scene records the orientation of every cross-section of the belt as a unit quaternion ${tex`F(u)`}, starting from ${tex`F(0) = 1`} at the plate. A twist by ${tex`\theta`} about the axis ${tex`n`} is</p>
			<p>${tex`F(u) = \cos\tfrac{\theta u}{2} + n\,\sin\tfrac{\theta u}{2},`}</p>
			<p>so one turn ends at ${tex`\cos\pi = -1`} and two turns at ${tex`\cos 2\pi = +1`}. The half angle is the whole story.</p>`],
		['Why two and not one', `
			<p>The unit quaternions form the sphere ${tex`S^3`}, and each rotation of space is given by exactly two of them, ${tex`q`} and ${tex`-q`}. A belt whose far end is back in place is therefore a path on ${tex`S^3`} from ${tex`1`} to either ${tex`1`} or ${tex`-1`}.</p>
			<p>After two turns it is a closed loop: a great circle through ${tex`1`} and ${tex`-1`}. On a sphere of dimension at least 2 every loop can be shrunk, by tipping the great circle over until it slides off like a rubber band off a ball. Each stage of that shrinking is a position of the belt, with the cube's orientation ${tex`F(1) = 1`} untouched throughout. After one turn the path joins two different points, and its ends are nailed down, so it cannot shrink.</p>
			<p>In symbols: ${tex`\pi_1(\mathrm{SO}(3)) = \Z/2`}. There are exactly two kinds of closed paths of rotations, and doing the nontrivial one twice gives the trivial one.</p>`],
	],
	figuresLead: `Two figures: why a loop can be shrunk and a path cannot, and how the sign shows up in an experiment.`,
	figures: [
		['fig-loop', loopFigure],
		['fig-spinor', spinorFigure],
	],
	connections: [
		['Interpolation', `The straight path between two orientations is a great-circle arc on the same ${tex`S^3`}; ${lab('slerp')} draws it in the same ball of rotations, and shows what the two signs ${tex`\pm q`} mean for the short and the long way round.`],
		['The double cover', `${tex`S^3 \to \mathrm{SO}(3)`} is two-to-one, and ${tex`S^3`} is the group ${tex`\mathrm{Spin}(3)`}. ${deep('spin', 'The Spin(4) page')} takes this to four and eight dimensions. The circles of the ${lab('hopf')} are the belts with a fixed nose direction.`],
		['Rotors', `In geometric algebra the same sign appears as ${tex`R = e^{-B\theta/2}`}: a full turn gives ${tex`R = -1`}. See ${lab('clifford')}.`],
		['Physics', `An electron's state is multiplied by ${tex`-1`} under a rotation by ${tex`2\pi`} and returns to itself only after ${tex`4\pi`}. The sign is observable: in neutron interferometers (Rauch and others; Werner and others, 1975) the interference pattern has period ${tex`4\pi`} in the rotation angle.`],
	],
};
