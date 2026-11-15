import * as THREE from 'three';
import { mountFigure } from '../../deep/page';
import { findDemo, labHref } from '../../demos';
import { mountNav } from '../../nav';
import { gluePunctuation, tex } from '../../tex';
import { holonomyFigure } from './figures/holonomy';
import { linkingFigure } from './figures/linking';
import { rollFigure } from './figures/roll';
import { stereoFigure } from './figures/stereo';
import { toriFigure } from './figures/tori';
import { mountStage } from './stage';
import { mountTries } from '../tries';
import { HOPF_TRIES } from './tries';
import '../../deep/deep.css';
import '../lab.css';

// The Hopf fibration page: the linked stage (stage.ts), Try cards that script
// it (tries.ts), five figures that take one idea each further, and the
// connections to the rest of the site.

const BASE = import.meta.env.BASE_URL;
const demo = findDemo('hopf')!;
const link = (name: string): string => {
	const d = findDemo(name)!;
	return `<a href="${labHref(d)}">${d.title}</a>`;
};
mountNav('lab', demo.name, `three r${THREE.REVISION}`);

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="lab-page">
		<div class="lab-top">
			<header class="lab-head">
				<h1>${demo.title}</h1>
				<p>${tex`h(q) = q\,\mathbf k\,\bar q`} sends each unit quaternion to a point of ${tex`S^2`}; the points of ${tex`S^3`} over one point form a circle</p>
				<span class="lab-status">${demo.status} · ${demo.context}</span>
			</header>
			<section class="stage">
				<div class="lab-panel total">
					<div class="view" id="total-view">
						<div class="tag"><b>${tex`S^3`}</b> fibres, stereographic projection to ${tex`\R^3`}</div>
					</div>
					<div class="controls" id="total-controls"></div>
				</div>
				<aside class="lab-panel base">
					<div class="lab-panel-head"><b>${tex`S^2`}</b><span>base: one point per fibre</span></div>
					<div class="view square" id="base-view"></div>
					<div class="controls" id="base-controls"></div>
					<div class="probe" id="probe"></div>
					<p class="legend">A fibre has the colour of its point: hue is longitude, brightness latitude. The top of the sphere is the north pole, whose fibre runs through infinity as the vertical axis.</p>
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
				<p>A unit quaternion ${tex`q`} rotates space, and ${tex`h(q) = q\,\mathbf k\,\bar q`} is where it sends the ${tex`z`} axis. Many rotations send ${tex`\hat z`} to the same point ${tex`p`}: take any one of them, ${tex`q_0`}, and follow it by a turn about the ${tex`z`} axis, which leaves ${tex`\hat z`} where it is. So the quaternions over ${tex`p`} form the circle ${tex`\{q_0 e^{\mathbf k\varphi}\}`}, the <b>fibre</b> over ${tex`p`}, and ${tex`S^3`} is a disjoint union of circles, one for each point of ${tex`S^2`}.</p>
			</div>
			<div>
				<h2>How it is drawn</h2>
				<p>The left view puts ${tex`S^3`} into ordinary space by stereographic projection from ${tex`q = 1`}, ${tex`q \mapsto (x, y, z)/(1 - w)`}. Circles stay circles, except the fibre through ${tex`q = 1`}, the one over the north pole, which runs off to infinity and comes back as the vertical axis. Fibres over points near the north pole are the huge ones. Turning the two views together about the vertical axis is exact: turning ${tex`S^2`} about its axis by ${tex`\theta`} is conjugation by ${tex`e^{\mathbf k\theta/2}`}, which turns the projected picture by the same ${tex`\theta`}.</p>
			</div>
		</section>

		<section class="lab-section lab-figures">
			<h2>Going further</h2>
			<p class="lab-lead">Five figures, each taking one idea from the views above further, and computing what it shows.</p>
			<div id="fig-roll"></div>
			<div id="fig-stereo"></div>
			<div id="fig-tori"></div>
			<div id="fig-linking"></div>
			<div id="fig-holonomy"></div>
		</section>

		<section class="lab-section connections">
			<h2>Connections</h2>
			<dl>
				<dt>Homotopy</dt>
				<dd>The linking number of two fibres (Figure 4) is the Hopf invariant. It showed in 1931 that ${tex`\pi_3(S^2) \neq 0`}, the first map from a sphere onto a lower-dimensional one that cannot be deformed to a constant, and in fact ${tex`\pi_3(S^2) = \mathbb Z`}. Maps with Hopf invariant one exist only for ${tex`S^3 \to S^2`}, ${tex`S^7 \to S^4`} and ${tex`S^{15} \to S^8`} (Adams, 1960), built from ${tex`\mathbb C`}, ${tex`\H`} and ${tex`\mathbb O`}: ${link('hopf8')}.</dd>
				<dt>Rotations</dt>
				<dd>A fibre is the roll about a fixed nose direction, and going once round it is two full rolls (Figure 1), the double cover ${tex`S^3 \to \mathrm{SO}(3)`} of the ${link('belt')} and of ${link('slerp')}. The fibres are Clifford parallels, the orbits of right multiplication by ${tex`e^{\mathbf k t}`}: <a href="${BASE}deep/spin/">the Spin(4) deep dive</a> derives them from the splitting of four-dimensional rotations.</dd>
				<dt>Geometry and physics</dt>
				<dd>The gap of Figure 5 is a connection's holonomy. Its curvature integrates to ${tex`2\pi`} over the sphere: the Dirac monopole of the lowest charge, which the ${link('forms')} demo finds on a triangulated sphere. Read ${tex`S^3`} as normalised spinors ${tex`(a, b) \in \mathbb C^2`}: ${tex`S^2`} is the Bloch sphere of a qubit or a spin-½ particle, the fibre is the global phase, and the gap is Berry's phase, ${tex`\Omega/2`}.</dd>
				<dt>Discrete Hopf fibrations</dt>
				<dd>Finite groups of unit quaternions cut each fibre into equal arcs: the 120 vertices of the 600-cell lie on twelve linked decagons, a discrete Hopf fibration, in <a href="${BASE}deep/e8/">the E₈ deep dive</a>.</dd>
			</dl>
		</section>
	</div>`;

const stage = mountStage();
mountTries(stage, app.querySelector<HTMLElement>('.try-grid')!, HOPF_TRIES);
mountFigure('fig-roll', rollFigure);
mountFigure('fig-stereo', stereoFigure);
mountFigure('fig-tori', toriFigure);
mountFigure('fig-linking', linkingFigure);
mountFigure('fig-holonomy', holonomyFigure);
gluePunctuation(app);
