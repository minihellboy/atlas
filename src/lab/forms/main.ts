import * as THREE from 'three';
import { mountFigure } from '../../deep/page';
import { findDemo, labHref, statusLabel } from '../../demos';
import { mountNav } from '../../nav';
import { gluePunctuation, tex } from '../../tex';
import { mountTries } from '../tries';
import { chiFigure } from './figures/chi';
import { modulusFigure } from './figures/modulus';
import { whitneyFigure } from './figures/whitney';
import { mountStage } from './stage';
import { TRIES } from './tries';
import '../../deep/deep.css';
import '../../deep/study.css';
import '../lab.css';
import './forms.css';

// The differential forms page: a stage with one surface and one 1-form on it
// (stage.ts), the chain complex beside it, Try cards (tries.ts), three
// figures, and the 3D scene of grad, curl and div behind the "solids" switch.

const BASE = import.meta.env.BASE_URL;
const demo = findDemo('forms')!;
const link = (name: string, label?: string): string => {
	const d = findDemo(name)!;
	return `<a href="${labHref(d)}">${label ?? d.title}</a>`;
};
mountNav('lab', demo.name, `three r${THREE.REVISION}`);

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="lab-page forms-page">
		<div class="lab-top">
			<header class="lab-head">
				<h1>${demo.title}</h1>
				<p>${tex`\int_R d\omega = \oint_{\partial R}\omega`} edge by edge, and every 1-form splits as ${tex`\omega = d\alpha + \delta\beta + h`}</p>
				<span class="lab-status">${statusLabel[demo.status]} · ${demo.context}</span>
			</header>
			<section class="stage">
				<div class="lab-panel total">
					<div class="view" id="forms-view">
						<div class="tag"></div>
					</div>
					<div class="controls" id="forms-controls"></div>
				</div>
				<aside class="lab-panel base">
					<div class="lab-panel-head"><b>The chain complex</b><span>one bar per space of forms</span></div>
					<div class="complex" id="complex"></div>
					<div class="forms-readout" id="forms-readout"></div>
					<div class="probe" id="probe"></div>
					<p class="legend" id="forms-legend"></p>
				</aside>
			</section>
		</div>

		<section class="lab-section" id="try">
			<h2>Try it</h2>
			<p class="lab-lead">Each card runs a short scene in the view above, with a caption saying what to look at. Touch the view or press stop to take over. The last two switch to the solids.</p>
			<div class="try-grid"></div>
		</section>

		<section class="lab-section lab-notes">
			<div>
				<h2>Forms as numbers on a mesh</h2>
				<p>Differential forms are the things one integrates: a 0-form at points, a 1-form along curves, a 2-form over surfaces. On a triangulated surface that is all one needs to store. A 0-form is a number per vertex, a 1-form a number per edge (its integral along the edge), a 2-form a number per triangle. The exterior derivative is then bookkeeping with signs: ${tex`d`} of a 0-form on an edge is head minus tail, ${tex`d`} of a 1-form on a triangle is the signed sum around its three edges. These are the matrices ${tex`d_0`} and ${tex`d_1`}, with entries ${tex`0`} and ${tex`\pm1`}; hover an edge in the view to see its column of ${tex`d_0`} and its row of ${tex`d_1`}.</p>
				<p>With these definitions <b>Stokes' theorem is an identity</b>, not an approximation: summing ${tex`d\omega`} over a region counts every interior edge twice with opposite signs, and the boundary is what survives. The same cancellation applied twice gives ${tex`d_1 d_0 = 0`}. The approximation is only in sampling a smooth form onto the edges, and it vanishes as the mesh is refined.</p>
				<h2>The Hodge decomposition</h2>
				<p>A metric gives an inner product on forms, here a diagonal Hodge star: each edge weighted by the length of its dual edge over its own length. With it every 1-form splits uniquely into three mutually orthogonal parts: an <span style="color:#6fb3f2">exact part</span> ${tex`d\alpha`}, the gradient of a potential, with no circulation; a <span style="color:#5fd3a6">co-exact part</span> ${tex`\delta\beta`}, the rotated gradient of a stream function, with no sources; and a <span style="color:#f2c14e">harmonic part</span> ${tex`h`}, with neither. Each takes one Poisson solve on the mesh. In fluid terms: a potential flow, a rotational flow, and a flow that circulates round the holes of the container.</p>
				<p>The harmonic forms are a space of dimension exactly ${tex`b_1`}, the first Betti number: 0 for the disc and the sphere, 2 for the torus, 4 for genus two. The panel draws this as linear algebra. The bar for ${tex`\Omega^1`} is ${tex`\operatorname{im} d_0`}, then ${tex`b_1`} harmonic dimensions, then a complement that ${tex`d_1`} maps one-to-one onto ${tex`\operatorname{im} d_1`}. Below the bars is the share of the current form's energy in each part.</p>
			</div>
			<div>
				<h2>Drawing a form, counting holes</h2>
				<p>With <b>✎ draw</b>, a stroke across the surface adds ${tex`\pm1`} to every edge it crosses, signed by the direction of the crossing. The stroke enters and leaves each triangle it passes through, so ${tex`d\omega`} is zero there: a closed stroke draws a <b>closed</b> 1-form. If the loop bounds a region, the form is ${tex`d`} of that region's indicator function, which makes it exact. If it goes round a handle, it is closed but not exact, and its harmonic part is the harmonic form <i>dual</i> to the loop: its integral around any other loop counts signed crossings with the drawn one. This is Poincaré duality, ${tex`H^1 \cong H_1`}, done by hand.</p>
				<p><b>Tree and cotree</b> finds such loops without drawing. A spanning tree of the vertices uses ${tex`V-1`} edges and a spanning tree of the faces uses ${tex`F-1`} more. By Euler's formula exactly ${tex`2g`} edges are left over, and each closes one loop of each tree: a basis of homology and, by crossing, a basis of closed forms (Eppstein 2003). Their harmonic parts are the basis ${tex`h_1, \dots, h_{2g}`} offered in the 1-form menu.</p>
				<h2>Stacks</h2>
				<p>Needham draws a 1-form as a <b>stack</b>: a family of equally spaced surfaces, with ${tex`\omega(v)`} the signed number of them that ${tex`v`} pierces (<i>Visual Differential Geometry and Forms</i>, §32.3.2). On a surface the layers are curves. The <b>stacks</b> button draws them for the part shown: in each triangle, the level curves of the potential obtained by integrating ${tex`\omega`} from one corner. For a closed form the pieces join into whole curves, and ${tex`\int_\gamma \omega`} is the layer spacing times the number of layers ${tex`\gamma`} crosses. For a form that is not closed they cannot join: layers end inside triangles, and ${tex`d\omega`} is the number of ends. That is the 2-form of the 1-form, read as a picture.</p>
				<h2>Zeros of a field</h2>
				<p>The <b>zeros</b> button marks where the field of the part shown vanishes, with its index: ${tex`+1`} for a source, sink or centre, ${tex`-1`} for a saddle. Around each vertex the scene adds up how far the field turns from triangle to triangle, measured against the edges it crosses, plus the angle defect at the vertex. This is always a whole multiple of ${tex`2\pi`}, and the multiples add up to ${tex`\chi`} exactly, because each edge is counted once from each end, with opposite signs (Poincaré–Hopf). On the torus a harmonic field has no zeros at all. On genus two every harmonic field has exactly two saddles: the ${tex`2g-2`} zeros of a holomorphic differential.</p>
			</div>
		</section>

		<section class="lab-section lab-notes">
			<div>
				<h2>In three dimensions</h2>
				<p>The <b>solids</b> switch replaces the surface with a meshed region of space, where the complex has one more step: ${tex`0 \to \Omega^0 \xrightarrow{\ \mathrm{grad}\ } \Omega^1 \xrightarrow{\ \mathrm{curl}\ } \Omega^2 \xrightarrow{\ \mathrm{div}\ } \Omega^3 \to 0`}. A 1-form is a circulation along each edge, a 2-form a flux through each face, a 3-form an amount in each tetrahedron. The fundamental theorem for gradients, Stokes' theorem and the divergence theorem become the same statement, and polynomial fields are sampled exactly, so both sides are equal rational numbers. The Betti numbers come from exact ranks: ${tex`(1, 0, 0, 0)`} for the cube, ${tex`(1, 1, 0, 0)`} with a tunnel, ${tex`(1, 3, 3, 1)`} for the 3-torus.</p>
			</div>
			<div>
				<h2>How it is computed</h2>
				<p>Surfaces are triangulated grids, and the genus-two surface is the zero set of a smooth function, meshed by marching tetrahedra and relaxed along the surface. The Hodge star is <i>barycentric</i>: always positive, so both Poisson solves are well posed. Figure 1 shows what it gets wrong, and what the cotan star gets right. The solves use conjugate gradients to a residual of ${tex`10^{-11}`}, and the panel prints how close to orthogonal the three parts come out. Vector fields are Whitney interpolants (Figure 3), averaged to the vertices for the particles. Ranks are exact: ${tex`\operatorname{rank} d_0 = V - 1`} and ${tex`\operatorname{rank} d_1 = F - 1`} (one less on a closed surface) are the two spanning trees.</p>
			</div>
		</section>

		<section class="lab-section lab-figures">
			<h2>Going further</h2>
			<p class="lab-lead">Three figures: what the Hodge star knows about geometry, three counts of χ that cannot disagree, and the interpolation that turns numbers back into fields.</p>
			<div id="fig-modulus"></div>
			<div id="fig-chi"></div>
			<div id="fig-whitney"></div>
		</section>

		<section class="lab-section connections">
			<h2>Connections</h2>
			<dl>
				<dt>The bundle behind the monopole</dt>
				<dd>The connection ${tex`A = \tfrac12(1-\cos\theta)\,d\varphi`} on the sphere is the Hopf bundle's, and its ${tex`2\pi`} is the holonomy that the ${link('hopf')} measures in its Figure 5. The two gauges in the 1-form menu are the two patches of that bundle.</dd>
				<dt>Gauge fields on a lattice</dt>
				<dd>Lattice gauge theory puts a connection on the edges and its curvature on the plaquettes, exactly as here, with a group in place of the numbers: <a href="${BASE}deep/yangmills/">the Yang–Mills deep dive</a>.</dd>
				<dt>Vortices</dt>
				<dd>The vortex pair of the "cut" Try is the two-dimensional picture of vorticity; ${link('vortex')} follows it on thin filaments in space.</dd>
				<dt>Complex forms</dt>
				<dd>On a complex manifold forms split by type and ${tex`d = \partial + \bar\partial`}. The harmonic fields on the genus-two surface are real parts of holomorphic differentials; <a href="${BASE}deep/s6/">the S⁶ deep dive</a> shows what goes wrong when the structure is only almost complex.</dd>
				<dt>Bivectors and area</dt>
				<dd>A 2-form measures oriented area, as a bivector does: ${link('clifford')}. Area-preserving maps preserve a 2-form: ${link('symplectic')}.</dd>
				<dt>Sources</dt>
				<dd>H. Whitney, <i>Geometric Integration Theory</i> (1957); J. Dodziuk, <i>Finite-difference approach to the Hodge theory of harmonic forms</i> (1976); T. Banchoff, <i>Critical points and curvature for embedded polyhedra</i> (1967); A. Hirani, <i>Discrete Exterior Calculus</i> (thesis, 2003); D. Eppstein, <i>Dynamic generators of topologically embedded graphs</i> (2003); M. Wardetzky, S. Mathur, F. Kälberer, E. Grinspun, <i>Discrete Laplace operators: no free lunch</i> (2007); T. Needham, <i>Visual Differential Geometry and Forms</i> (2021): the stack picture of a 1-form (§32.3.2), Poincaré–Hopf and the ${tex`2\pi\chi`} of a polyhedron; M. Stone and P. Goldbart, <i>Mathematics for Physics</i> (2009), ch. 16, on the monopole bundle and Berry's phase.</dd>
			</dl>
		</section>
	</div>`;

const stage = mountStage();
mountTries(stage, app.querySelector<HTMLElement>('.try-grid')!, TRIES);
mountFigure('fig-modulus', modulusFigure);
mountFigure('fig-chi', chiFigure);
mountFigure('fig-whitney', whitneyFigure);
gluePunctuation(app);
