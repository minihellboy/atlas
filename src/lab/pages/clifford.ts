import { tex } from '../../tex';
import { driftFigure, mirrorsFigure } from '../figures/clifford';
import { C, deep, lab, type LabPage } from '../content';

export const page: LabPage = {
	lede: `a plane is a bivector ${tex`B`} with ${tex`B^2 = -1`}; the rotor ${tex`R = e^{-B\theta/2}`} turns every vector by ${tex`v \mapsto R\,v\,\tilde R`}`,
	tag: `<b>A plane as an oriented disc</b>, and a vector turned in it`,
	legend: [
		[C.gold, `The <b>bivector</b> ${tex`B`}: an oriented disc. Only its plane, its area and the sense of circulation matter.`],
		['#d6d6e0', `The vector ${tex`v`} before the rotation.`],
		[C.green, `${tex`R\,v\,\tilde R`}: the same vector turned by ${tex`\theta`} in the plane of ${tex`B`}. The dashed curve is its path.`],
		[C.violet, `A <b>second plane</b> ${tex`B_2`} and the vector after both rotations, when composing.`],
		[C.white, `The plane of the product ${tex`R_2R_1`}: composing two rotations is multiplying two rotors.`],
	],
	controls: `<b>bivector B</b> picks the plane and <b>θ</b> the angle, up to 720°. <b>R₂R₁</b> adds a second rotor and shows the plane and angle of the product. <b>Bott table</b> opens the classification of all Clifford algebras, computed on the spot.`,
	tries: [
		{
			title: 'A full turn is −1',
			text: 'Sweep the angle to 360° and on to 720°. The vector is back after one turn; the rotor needs two.',
			async run(stage, { say, tween, wait }) {
				const scene = await stage.lab();
				scene.set('turn', false);
				scene.set('Bott table', false);
				scene.set('R₂R₁', false);
				scene.set('bivector B', 'e₁e₂ (normal e₃)');
				say(`${tex`R = \cos\tfrac\theta2 - B\sin\tfrac\theta2`}. The vector turns by ${tex`\theta`}; the rotor only by ${tex`\theta/2`}.`);
				await tween(8, (t) => scene.set('θ (degrees)', Math.round(360 * t), false));
				say(`${tex`\theta = 360°`}: the vector is where it started, and ${tex`R = -1`}. The rotor has gone half way round its circle.`);
				await wait(4);
				await tween(8, (t) => scene.set('θ (degrees)', Math.round(360 + 360 * t), false));
				say(`${tex`\theta = 720°`}: now ${tex`R = +1`}. Rotors cover rotations twice, exactly as unit quaternions do.`);
			},
		},
		{
			title: 'A tilted plane',
			text: 'The same formula in a plane that is not a coordinate plane. No axis is needed, only the plane.',
			async run(stage, { say, tween }) {
				const scene = await stage.lab();
				scene.set('turn', false);
				scene.set('Bott table', false);
				scene.set('R₂R₁', false);
				scene.set('bivector B', 'tilted');
				say(`A rotation happens <b>in a plane</b>. In three dimensions a plane has a normal, the axis, but in four dimensions it does not, and the bivector picture still works.`);
				await tween(10, (t) => scene.set('θ (degrees)', Math.round(300 * t), false));
			},
		},
		{
			title: 'Compose two rotors',
			text: 'Rotate in one plane, then in another. The product rotor is again a single rotation in a third plane.',
			async run(stage, { say, tween, wait }) {
				const scene = await stage.lab();
				scene.set('turn', false);
				scene.set('Bott table', false);
				scene.set('bivector B', 'e₁e₂ (normal e₃)');
				scene.set('θ (degrees)', 90);
				scene.set('R₂R₁', true);
				say(`First ${tex`R_1`}: 90° in the gold plane. Then ${tex`R_2`} in the violet plane. The white disc is the plane of ${tex`R_2R_1`}, read off from the product.`);
				await wait(3);
				await tween(9, (t) => scene.set('second θ', Math.round(180 * t), false));
				say(`Euler's theorem, as a multiplication: two rotations compose to one rotation. Multiplying four numbers by four numbers replaces multiplying 3 × 3 matrices.`);
			},
		},
	],
	notes: [
		['What you are looking at', `
			<p>Clifford's geometric algebra multiplies vectors. For two vectors, ${tex`ab = a\cdot b + a\wedge b`}: a number, measuring how parallel they are, plus a <b>bivector</b>, the oriented parallelogram they span. A unit bivector ${tex`B = e_1e_2`} squares to ${tex`-1`}, because ${tex`e_1e_2e_1e_2 = -e_1e_1e_2e_2 = -1`}. So every plane comes with its own imaginary unit, and</p>
			<p>${tex`R = e^{-B\theta/2} = \cos\tfrac\theta2 - B\,\sin\tfrac\theta2`}</p>
			<p>is a point on a circle in the plane spanned by ${tex`1`} and ${tex`B`}. The sandwich ${tex`R\,v\,\tilde R`} leaves the part of ${tex`v`} perpendicular to the plane alone and turns the part inside it by ${tex`\theta`}: half from the left factor, half from the right.</p>
			<p>Where the half angle comes from: reflecting ${tex`v`} in the mirror perpendicular to a unit vector ${tex`a`} is ${tex`v \mapsto -a\,v\,a`}. Two reflections, in mirrors at angle ${tex`\theta/2`}, make a rotation by ${tex`\theta`}, and the product ${tex`ba`} of the two mirror normals is the rotor.</p>`],
		['Rotors are quaternions', `
			<p>The products of an even number of vectors in ${tex`\R^3`} are spanned by ${tex`1, e_2e_3, e_3e_1, e_1e_2`}. The three bivectors square to ${tex`-1`} and anticommute, and with ${tex`i = e_3e_2`}, ${tex`j = e_1e_3`}, ${tex`k = e_2e_1`} they satisfy Hamilton's relations ${tex`i^2 = j^2 = k^2 = ijk = -1`}. The even part of the algebra of space <i>is</i> the quaternions, and Hamilton's ${tex`i, j, k`} are the three coordinate planes, not the three axes.</p>
			<p>For a space with ${tex`p`} positive and ${tex`q`} negative directions the algebra ${tex`\mathrm{Cl}(p, q)`} is always a matrix algebra over ${tex`\R`}, ${tex`\mathbb{C}`} or ${tex`\H`}, or two copies of one, and which of these depends only on ${tex`p - q`} modulo 8. The Bott table in the scene computes this pattern; it is the algebraic form of Bott periodicity.</p>`],
	],
	figuresLead: `Two figures: where the half angle comes from, and what rotors are good for in practice.`,
	figures: [
		['fig-mirrors', mirrorsFigure],
		['fig-drift', driftFigure],
	],
	connections: [
		['Quaternions', `${lab('slerp')} interpolates rotors along a great circle; ${lab('belt')} shows why ${tex`R`} and ${tex`-R`} are the same rotation but different paths.`],
		['Higher dimensions', `In four dimensions the bivectors split into two commuting families, self-dual and anti-self-dual, and a rotation is a pair of quaternions: ${deep('spin', 'Spin(4) = S³ × S³')}. In eight, the rotor group has three 8-dimensional representations: triality.`],
		['Planes as forms', `A bivector is the same kind of object as a 2-form: it measures oriented area. ${lab('forms')} and ${lab('forms3d')} integrate such things over meshes.`],
		['Division algebras', `${tex`\R, \mathbb{C}, \H`} appear in the Bott table because they are the only associative division algebras over ${tex`\R`}. The octonions do not: ${lab('hopf8')}.`],
	],
};
