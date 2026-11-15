import { tex } from '../../tex';
import { C, deep, lab, type LabPage } from '../content';

export const page: LabPage = {
	lede: `vorticity concentrated on closed curves, each moved by the velocity of all: ${tex`u(x) = \frac{\Gamma}{4\pi}\oint \frac{dy \times (x - y)}{|x - y|^3}`}`,
	tag: `<b>Vortex filaments</b> in an ideal fluid, moving under their own induced flow`,
	legend: [
		[C.grey, `Each <b>tube</b> is a vortex filament: fluid circulates around it with total circulation ${tex`\Gamma`}.`],
		[C.grey, `Its colour shows the local <b>stretching rate</b> or <b>curvature</b>. Stretching a filament makes it thinner and spins it faster.`],
		[C.grey, `<b>Tracers</b> are fluid particles carried by the flow.`],
		[C.grey, `The readout compares the ring's measured speed with <b>Kelvin's formula</b> and tracks the impulse, which the motion must conserve.`],
	],
	controls: `<b>circulation Γ</b> and <b>core radius a</b> set the strength and thickness of the filaments. <b>perturbation</b> and <b>wave mode</b> ripple the rings before a restart. <b>colour</b> chooses what the tubes show; <b>follow camera</b> travels with the rings.`,
	notes: [
		['What you are looking at', `
			<p>In a fluid without viscosity, vortex lines are carried along by the flow (Helmholtz, 1858), and the flow is in turn determined by the vorticity through the Biot–Savart law, the same integral that gives the magnetic field of a current. So a thin vortex filament moves itself: every point of it is pushed by the velocity that the rest of the filament induces there.</p>
			<p>A circular ring induces a flow through its own centre and so travels along its axis, like a smoke ring, at Kelvin's speed</p>
			<p>${tex`U = \frac{\Gamma}{4\pi R}\Big(\log\frac{8R}{a} - \frac14\Big).`}</p>
			<p>Thinner and smaller rings are faster. Two rings on the same axis <b>leapfrog</b>: the rear one is drawn into the flow of the front one, shrinks, speeds up and passes through it; then the roles are exchanged.</p>`],
		['Why it needs a core', `
			<p>For an infinitely thin curved filament the Biot–Savart integral diverges logarithmically at the filament itself: the ${tex`\log(8R/a)`} in Kelvin's formula is that divergence, cut off by the core radius ${tex`a`}. The scene uses the Rosenhead–Moore regularisation, replacing ${tex`|r|^3`} by ${tex`(|r|^2 + \delta^2)^{3/2}`}, and integrates the kernel exactly over straight segments.</p>
			<p>Stretching is the mechanism by which three-dimensional flows could become singular: a vortex tube stretched by the surrounding flow intensifies, which strengthens the flow that stretches it. Whether this feedback can run away in finite time, for the Euler equations or with viscosity for Navier–Stokes, is the regularity problem.</p>`],
	],
	connections: [
		['Blowup', `${deep('navierstokes', 'Finite-time blowup for Navier–Stokes')} covers the 2026 claims about forced blowup and what their Lean statements certify.`],
		['Curl', `Vorticity is the curl of velocity. ${lab('forms3d')} shows curl as one step of the complex grad → curl → div, and why a divergence-free field in a region with a hole can circulate without vorticity.`],
		['From particles to fluids', `${lab('boltzmann')}: the fluid equations themselves are a limit of colliding particles.`],
	],
};
