import * as THREE from 'three';
import { mountFigure } from '../../deep/page';
import { findDemo, labHref } from '../../demos';
import { mountNav } from '../../nav';
import { gluePunctuation, tex } from '../../tex';
import { mountTries } from '../tries';
import { chordFigure } from './figures/chord';
import { coverFigure } from './figures/cover';
import { speedFigure } from './figures/speed';
import { squadFigure } from './figures/squad';
import { mountStage } from './stage';
import { TRIES } from './tries';
import '../../deep/deep.css';
import '../../deep/study.css';
import '../lab.css';

// The slerp page: a linked stage (stage.ts) showing one interpolation as a
// moving object and as a path in the ball of rotations, Try cards that script
// it (tries.ts), four figures and the connections to the rest of the site.

const BASE = import.meta.env.BASE_URL;
const demo = findDemo('slerp')!;
const link = (name: string, label?: string): string => {
	const d = findDemo(name)!;
	return `<a href="${labHref(d)}">${label ?? d.title}</a>`;
};
mountNav('lab', demo.name, `three r${THREE.REVISION}`);

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="lab-page">
		<div class="lab-top">
			<header class="lab-head">
				<h1>${demo.title}</h1>
				<p>${tex`q(t) = \dfrac{\sin((1-t)\Omega)}{\sin\Omega}\,q_0 + \dfrac{\sin(t\Omega)}{\sin\Omega}\,q_1`}, ${tex`\cos\Omega = q_0\cdot q_1`}: the great-circle arc between two orientations</p>
				<span class="lab-status">${demo.status} · ${demo.context}</span>
			</header>
			<section class="stage">
				<div class="lab-panel total">
					<div class="view" id="object-view">
						<div class="tag"><b>The object</b> turning from pose A (blue) to pose B (gold); its nose draws the green curve</div>
					</div>
					<div class="controls" id="object-controls"></div>
				</div>
				<aside class="lab-panel base">
					<div class="lab-panel-head"><b>The ball of rotations</b><span>the point ${tex`\theta\,n`}, radius ${tex`\pi`}</span></div>
					<div class="view square" id="ball-view"></div>
					<div class="controls" id="ball-controls"></div>
					<div class="probe" id="probe"></div>
					<p class="legend">Every rotation is a turn by some angle ${tex`\theta \le 180°`} about some axis ${tex`n`}, and is drawn at ${tex`\theta n`}: the identity at the centre, half turns on the surface. A half turn about ${tex`n`} and about ${tex`-n`} are the same, so opposite surface points are one rotation. Green dots mark equal steps of ${tex`t`}. The two views turn together.</p>
				</aside>
			</section>
		</div>

		<section class="lab-section" id="try">
			<h2>Try it</h2>
			<p class="lab-lead">Each card runs a short scene on the views above, with a caption saying what to look at. Touch the views or press stop to take over.</p>
			<div class="try-grid"></div>
		</section>

		<section class="lab-section lab-notes">
			<div>
				<h2>What the two views show</h2>
				<p>An orientation of an object in space is a rotation: the one that carries a reference pose to it. Animating from one orientation to another means choosing a path of rotations between them, and the set of all rotations is a curved three-dimensional space, so there is no obvious straight line.</p>
				<p>A unit quaternion ${tex`q = \cos\tfrac\theta2 + n\sin\tfrac\theta2`} is a rotation by ${tex`\theta`} about the unit vector ${tex`n`}, acting by ${tex`v \mapsto q\,v\,\bar q`}. Unit quaternions are the points of the sphere ${tex`S^3`} in four dimensions, and on a sphere the straight lines are great circles. <b>Slerp</b>, spherical linear interpolation, moves along the great circle through ${tex`q_0`} and ${tex`q_1`} at constant speed. The formula above is that arc written in terms of its two endpoints: the weights are chosen so that the result has length 1 and its angle from ${tex`q_0`} is ${tex`t\Omega`}.</p>
				<p>Seen as a motion of the object, this is the simplest one possible: a turn about a single fixed axis at a constant rate, ${tex`q(t) = (q_1q_0^{-1})^t\,q_0`}. The left view shows that axis; the right view shows the path among all rotations.</p>
			</div>
			<div>
				<h2>How it is drawn</h2>
				<p>A 3-sphere cannot be drawn, but half of it is enough, since ${tex`q`} and ${tex`-q`} are the same rotation. The right view takes the half with ${tex`w \ge 0`} and flattens it to a ball: the quaternion ${tex`\cos\tfrac\theta2 + n\sin\tfrac\theta2`} goes to the point ${tex`\theta n`}. This is the logarithm map of the rotation group, and it is exact along every line through the centre: distance from the centre is the angle of rotation. Away from the centre it distorts, which is why the great-circle arc between two general poses looks curved, and why <i>centre on start</i> straightens it.</p>
				<p>The gold line in the left view is the instantaneous axis, computed from the path by ${tex`\omega = 2\,\dot q\,\bar q`}. For slerp it coincides with the dashed fixed axis. The readout shows ${tex`|q(t)|`}, which is 1 for every method except plain lerp.</p>
				<p>The four methods: <b>slerp</b>; <b>nlerp</b>, the straight chord pushed back onto the sphere; <b>lerp</b>, the chord itself; and <b>euler</b>, which converts both poses to three angles about the coordinate axes and interpolates each angle separately.</p>
			</div>
		</section>

		<section class="lab-section lab-figures">
			<h2>Going further</h2>
			<p class="lab-lead">Four figures, each taking one idea from the views above further, and computing what it shows.</p>
			<div id="fig-chord"></div>
			<div id="fig-speed"></div>
			<div id="fig-cover"></div>
			<div id="fig-squad"></div>
		</section>

		<section class="lab-section connections">
			<h2>Connections</h2>
			<dl>
				<dt>The double cover</dt>
				<dd>The two signs ${tex`\pm q`} of Figure 3 are the two sheets of ${tex`S^3 \to \mathrm{SO}(3)`}. A closed path of rotations that ends at ${tex`-q`} cannot be undone: that is the ${link('belt')}, drawn in the same ball of rotations. <a href="${BASE}deep/spin/">The Spin(4) page</a> takes the same picture to four and eight dimensions.</dd>
				<dt>The sphere of quaternions</dt>
				<dd>The great circles of ${tex`S^3`} through ${tex`1`} are the one-parameter groups ${tex`e^{tn}`}. The circles of the ${link('hopf')} are great circles too: all the quaternions that point a nose the same way, differing by a roll.</dd>
				<dt>Rotors</dt>
				<dd>In geometric algebra the same interpolation is ${tex`R(t) = R_0\,e^{-tB\theta/2}`}: a rotor turning in one fixed plane ${tex`B`}, which makes sense in any dimension. See ${link('clifford')}.</dd>
				<dt>Why not average</dt>
				<dd>The mean of two points of a sphere is inside it. Any set that is not convex has this problem; in ${link('condorcet')} it is the set of consistent rankings, and the mean of consistent opinions is a cycle.</dd>
				<dt>History</dt>
				<dd>Ken Shoemake introduced slerp and squad to computer graphics in <i>Animating rotation with quaternion curves</i> (SIGGRAPH 1985). The formula itself is the classical parametrisation of a great-circle arc.</dd>
			</dl>
		</section>
	</div>`;

const stage = mountStage();
mountTries(stage, app.querySelector<HTMLElement>('.try-grid')!, TRIES);
mountFigure('fig-chord', chordFigure);
mountFigure('fig-speed', speedFigure);
mountFigure('fig-cover', coverFigure);
mountFigure('fig-squad', squadFigure);
gluePunctuation(app);
