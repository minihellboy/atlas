import { figure } from '../figure';
import { criticalZeros } from '../../scenes/zeta/math';

const gold = 'var(--accent)', green = 'var(--green)', muted = 'var(--muted)';
const line = (x1: number, y1: number, x2: number, y2: number, color = 'var(--line)', dash = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
const label = (x: number, y: number, s: string, color = muted, anchor = 'middle') => `<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}" font-size="12">${s}</text>`;
const svg = (content: string, title: string, h = 280) => `<svg viewBox="0 0 700 ${h}" role="img" aria-label="${title}">${content}</svg>`;

// Use the same framed figure, controls row and caption as the other studies.
function plotFigure(host: HTMLElement, number: string, title: string, body: string, controls: string, caption: string): void {
  const f = figure(host, `Figure ${number}`, title, caption);
  f.root.classList.add('quasirh-figure');
  f.body.innerHTML = body + '<p class="fig-readout readout" aria-live="polite"></p>';
  f.controls.innerHTML = controls;
  f.caption.classList.add('fig-note');
}

export function stripFigure(host: HTMLElement): void {
  const zeros = criticalZeros(60);
  plotFigure(host, "1", "A strip, at every height", `<div class="strip-plot"></div>`, `<div class="segmented" role="group" aria-label="Select a zero confinement statement"><button data-a="0">Classical</button><button data-a="${1 / 12}">11/12</button><button data-a="${1 / 8}">7/8</button><button data-a="0.5">RH</button></div>`, `Dots are numerically located critical-line zeros up to height 60. The selected walls illustrate a statement about <em>all</em> heights; the dots do not establish it.`);
  const draw = (a: number) => {
    const x = (s: number) => 90 + s * 520, y = (t: number) => 245 - t * 3.4;
    let plot = `<rect x="${x(a)}" y="25" width="${Math.max(1, (1 - 2 * a) * 520)}" height="220" fill="${gold}" fill-opacity="0.08"/>`;
    for (const s of [0, 0.5, 1]) plot += line(x(s), 20, x(s), 250, s === 0.5 ? 'var(--green)' : 'var(--line)', s === 0.5 ? '3 5' : '') + label(x(s), 273, s === 0.5 ? '½' : String(s));
    for (const t of [0, 20, 40, 60]) plot += line(85, y(t), 615, y(t), 'var(--line)') + label(72, y(t) + 4, String(t), muted, 'end');
    plot += line(x(a), 20, x(a), 250, gold) + line(x(1 - a), 20, x(1 - a), 250, gold);
    plot += zeros.map(t => `<circle cx="${x(0.5)}" cy="${y(t)}" r="3.8" fill="${green}"><title>½ + ${t.toFixed(6)}i</title></circle>`).join('');
    plot += label(46, 20, 'Im s') + label(658, 273, 'Re s');
    host.querySelector('.strip-plot')!.innerHTML = svg(plot, `Zeros on the critical line, with illustrated boundaries ${a} and ${1 - a}`);
    host.querySelector('.fig-readout')!.textContent = a === 0 ? 'Classical theorem · 0 < Re s < 1' : a === 0.5 ? 'Riemann hypothesis · Re s = ½ · still open' : a === 1 / 8 ? 'September 30 paper · ⅛ ≤ Re s ≤ ⅞ · Lean source available' : 'October 5 paper · ¹⁄₁₂ ≤ Re s ≤ ¹¹⁄₁₂ · separate shorter argument';
    host.querySelectorAll<HTMLButtonElement>('button').forEach(b => {
      const active = Number(b.dataset.a) === a;
      b.setAttribute('aria-pressed', String(active));
      b.classList.toggle('on', active);
    });
  };
  host.querySelectorAll<HTMLButtonElement>('button').forEach(b => b.addEventListener('click', () => draw(Number(b.dataset.a))));
  draw(1 / 8);
}

export function zeroWave(host: HTMLElement): void {
  plotFigure(host, "2", "One hypothetical pair of zeros", `<div class="wave-plot"></div>`, `<label class="range-label">Real part β <input type="range" min="0.5" max="0.98" step="0.005" value="0.875" aria-label="Hypothetical zero real part"/><output></output></label>`, `One conjugate pair’s contribution divided by x, with γ = 14.134725 fixed and log x from 2 to 30. Moving β off ½ is hypothetical. This is not a plot or bound for the full prime-counting error.`);
  const input = host.querySelector('input')!;
  const draw = () => {
    const beta = Number(input.value), gamma = 14.134725;
    const pts: string[] = [], top: string[] = [], bottom: string[] = [];
    for (let i = 0; i <= 1400; i++) {
      const t = 2 + 28 * i / 1400, x = 48 + 610 * i / 1400;
      const envelope = 2 * Math.exp((beta - 1) * t) / Math.hypot(beta, gamma);
      const v = -2 * Math.exp((beta - 1) * t) * (beta * Math.cos(gamma * t) + gamma * Math.sin(gamma * t)) / (beta * beta + gamma * gamma);
      pts.push(`${x},${130 - v * 750}`); top.push(`${x},${130 - envelope * 750}`); bottom.push(`${x},${130 + envelope * 750}`);
    }
    host.querySelector('.wave-plot')!.innerHTML = svg(line(48, 130, 660, 130) + `<polyline points="${top.join(' ')}" fill="none" stroke="${gold}" stroke-dasharray="4 4"/><polyline points="${bottom.join(' ')}" fill="none" stroke="${gold}" stroke-dasharray="4 4"/><polyline points="${pts.join(' ')}" fill="none" stroke="${green}" stroke-width="1.1"/>` + label(48, 258, '2') + label(660, 258, '30') + label(355, 275, 'log x') + label(48, 22, 'pair / x', muted, 'start'), 'A hypothetical zero pair produces a decaying oscillation relative to x');
    host.querySelector('output')!.textContent = beta.toFixed(3);
    host.querySelector('.fig-readout')!.textContent = `Relative envelope ∝ x^(${(beta - 1).toFixed(3)}). A smaller β makes this contribution decay faster relative to the main term x.`;
  };
  input.addEventListener('input', draw); draw();
}

export function mobiusFigure(host: HTMLElement): void {
  const nMax = 2000, mu = new Int8Array(nMax + 1).fill(1), prime = new Uint8Array(nMax + 1).fill(1);
  mu[0] = 0;
  for (let p = 2; p <= nMax; p++) if (prime[p]) {
    for (let n = p; n <= nMax; n += p) { mu[n] *= -1; if (n !== p) prime[n] = 0; }
    for (let n = p * p; n <= nMax; n += p * p) mu[n] = 0;
  }
  const sums = new Int32Array(nMax + 1);
  for (let n = 1; n <= nMax; n++) sums[n] = sums[n - 1] + mu[n];
  plotFigure(host, "3", "Cancellation you can count", `<div class="mobius-plot"></div><div class="mu-strip" aria-label="First 32 Möbius values"></div>`, `<label class="range-label">Integers counted <input type="range" min="20" max="2000" step="20" value="600" aria-label="Number of integers in Möbius sum"/><output></output></label>`, `Green +1, coral −1, muted 0. This is the ordinary integer sum M(x), computed exactly. The proof uses smoothed, character-twisted sums over ideals of the Eisenstein integers.`);
  host.querySelector('.mu-strip')!.innerHTML = Array.from({length:32}, (_,i) => `<span class="mu-${mu[i+1] === 1 ? 'plus' : mu[i+1] === -1 ? 'minus' : 'zero'}" title="μ(${i+1}) = ${mu[i+1]}">${mu[i+1] === 1 ? '+' : mu[i+1] === -1 ? '−' : '0'}</span>`).join('');
  const input = host.querySelector('input')!;
  const draw = () => {
    const n = Number(input.value), scale = Math.sqrt(n) * 1.2;
    let curve = '', up = '', down = '';
    for (let k = 1; k <= n; k++) {
      const x = 48 + k / n * 610;
      curve += `${x},${130 - sums[k] / scale * 100} `;
      up += `${x},${130 - Math.sqrt(k) / scale * 100} `;
      down += `${x},${130 + Math.sqrt(k) / scale * 100} `;
    }
    host.querySelector('.mobius-plot')!.innerHTML = svg(line(48, 130, 660, 130) + `<polyline points="${up}" fill="none" stroke="${gold}" stroke-dasharray="4 4"/><polyline points="${down}" fill="none" stroke="${gold}" stroke-dasharray="4 4"/><polyline points="${curve}" fill="none" stroke="${green}" stroke-width="2"/>` + label(640, 32, '+√x', gold) + label(640, 242, '−√x', gold) + label(48, 270, '0') + label(660, 270, String(n)), 'Exact Möbius partial sums and square root comparison curves');
    host.querySelector('output')!.textContent = String(n);
    host.querySelector('.fig-readout')!.textContent = `M(${n}) = ${sums[n]}. A universal |M(x)| ≤ √x bound is false. These dashed curves show a comparison scale; RH allows x^(½ + ε) with a constant depending on ε.`;
  };
  input.addEventListener('input', draw); draw();
}

export function amplifierFigure(host: HTMLElement): void {
  plotFigure(host, "4", "Where 11/12 comes from", `<div class="energy-ledger"><div><span>Total family energy</span><b data-energy></b></div><div><span>Repeated copies, ignoring logs</span><b data-copies></b></div><div><span>Divide, then take √</span><b data-result></b></div></div><div class="budget-plot"></div>`, `<label class="range-label">Extra averaging ϑ <input type="range" min="0.001" max="0.1" step="0.001" value="0.024" aria-label="Extra averaging exponent theta"/><output></output></label>`, `Exponent accounting from (2.3)–(2.5) of the shorter paper. Logarithms and arbitrarily small ε losses are suppressed here; implicit constants are not set to 1. Each ϑ must be positive.`);
  const input = host.querySelector('input')!;
  const draw = () => {
    const theta = Number(input.value), h = 1 + theta, e = (1 + 5 * h / 6) / 2, err = 1 - h / 6;
    host.querySelector('[data-energy]')!.textContent = `D^${(1+h).toFixed(4)}`;
    host.querySelector('[data-copies]')!.textContent = `D^${(h/6).toFixed(4)}`;
    host.querySelector('[data-result]')!.textContent = `D^${e.toFixed(4)}`;
    host.querySelector('output')!.textContent = theta.toFixed(3);
    const x = (a: number) => 80 + (a - 0.8) / 0.2 * 560;
    host.querySelector('.budget-plot')!.innerHTML = svg(line(80, 72, 640, 72) + [0.8, 0.875, 11/12, 1].map((a,i) => line(x(a), 62, x(a), 82) + label(x(a), 105, ['0.8','7/8','11/12','1'][i])).join('') + `<circle cx="${x(e)}" cy="72" r="7" fill="${green}"/><circle cx="${x(err)}" cy="72" r="5" fill="${gold}"/>` + label(x(e), 42, 'family bound', green) + label(x(err), 22, 'copy error', gold), 'Exponents of the family bound and sixth-power copy error', 125);
    host.querySelector('.fig-readout')!.textContent = `|A₁(D)| ≪ D^${e.toFixed(4)} + D^${err.toFixed(4)}, with ε losses. As ϑ → 0⁺, the dominant exponent tends to 11/12. This argument alone does not reach 7/8.`;
  };
  input.addEventListener('input', draw); draw();
}

export function continuationFigure(host: HTMLElement): void {
  plotFigure(host, "5", "The last contradiction, assuming the two estimates", `<div class="gap-plot"></div>`, `<label class="range-label">Putative supremum β <input data-kind="beta" type="range" min="0.876" max="1" step="0.001" value="0.94"/><output></output></label><label class="range-label">Low-bound loss ω <input data-kind="omega" type="range" min="0.001" max="0.08" step="0.001" value="0.02"/><output></output></label><label class="range-label">Error saving σ <input data-kind="sigma" type="range" min="0.001" max="0.08" step="0.001" value="0.03"/><output></output></label>`, `This checks the final exponent comparison, conditional on two bounds for the same signal and uniform positive parameters. Moving a slider does not establish either analytic estimate.`);
  const inputs = [...host.querySelectorAll<HTMLInputElement>('input')];
  const draw = () => {
    const [beta, omega, sigma] = inputs.map(e => Number(e.value));
    inputs.forEach(e => e.nextElementSibling!.textContent = Number(e.value).toFixed(3));
    // Sliders use thousandths. Compare integer ticks so an equality such as
    // 0.876 − 0.875 − 0.001 cannot become a false positive floating-point gap.
    const delta = Math.min(Math.round(beta * 1000) - 875 - Math.round(omega * 1000), Math.round(sigma * 1000)) / 1000;
    const boundary = beta - delta, x = (v: number) => 60 + (v - 0.8) / 0.3 * 590;
    let plot = line(60, 80, 650, 80);
    for (const v of [0.8,0.875,1,1.1]) plot += line(x(v),74,x(v),86) + label(x(v),112,v === .875 ? '7/8' : String(v));
    if(delta > 0) plot += `<rect x="${x(boundary)}" y="55" width="${x(beta)-x(boundary)}" height="25" fill="${green}" fill-opacity=".22"/>`;
    plot += line(x(boundary),45,x(boundary),80,delta > 0 ? green : 'var(--red)') + label(x(boundary),29,'β − δ',delta > 0 ? green : 'var(--red)');
    plot += `<circle cx="${x(beta)}" cy="80" r="5" fill="${gold}"/>` + label(x(beta),53,'β',gold);
    host.querySelector('.gap-plot')!.innerHTML = svg(plot,'A positive continuation gap to the left of the proposed zero supremum',130);
    host.querySelector('.fig-readout')!.textContent = delta > 0
      ? `δ = ${delta.toFixed(3)} > 0. The signal exponent is at most ${Math.max(3/16+omega,beta-11/16-sigma).toFixed(4)}. Continuation to Re s > ${boundary.toFixed(3)} would exclude zeros arbitrarily close to β = ${beta.toFixed(3)}: contradiction.`
      : `No positive improvement: δ = ${delta.toFixed(3)}. The required condition ω < β − 7/8 fails. These parameters cannot close the argument.`;
  };
  inputs.forEach(e => e.addEventListener('input',draw)); draw();
}
