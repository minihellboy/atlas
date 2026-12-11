import { figure, slider } from '../figure';
import { tex, texBlock } from '../../tex';
import * as M from './advanced-math';

const green = 'var(--green)', gold = 'var(--accent)', blue = 'var(--blue)', red = 'var(--red)';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fixed = (n: number, digits = 4) => Math.abs(n) < 10 ** -digits / 2 ? (0).toFixed(digits) : n.toFixed(digits);
const complex = (z: M.C) => `${fixed(z.re)} ${z.im < -0.00005 ? '−' : '+'} ${fixed(Math.abs(z.im))}i`;
const eis = (z: M.E) => `${z.a}${z.b < 0 ? ' − ' : ' + '}${Math.abs(z.b)}ω`;
const ln = (a: number, b: number, c: number, d: number, color = 'var(--line)', dash = '') => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${color}" stroke-dasharray="${dash}"/>`;
const txt = (x: number, y: number, s: string, color = 'var(--muted)', anchor = 'middle') => `<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}" font-size="12">${esc(s)}</text>`;
const dot = (x: number, y: number, radius: number, color: string, title = '') => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${color}">${title ? `<title>${esc(title)}</title>` : ''}</circle>`;
const svg = (body: string, title: string, h = 310) => `<svg viewBox="0 0 700 ${h}" role="img" aria-label="${esc(title)}">${body}</svg>`;
const linePath = (points: M.C[], x: number, y: number, scale: number, color: string) => `<polyline points="${points.map(p => `${x + p.re * scale},${y - p.im * scale}`).join(' ')}" fill="none" stroke="${color}" stroke-width="2"/>`;
function frame(host: HTMLElement, title: string, caption: string) {
  const f = figure(host, 'Workbench', title, caption);
  f.root.classList.add('quasirh-figure', 'study-figure');
  f.body.innerHTML = `<p class="diagram-hint">↔ Scroll the diagram horizontally on a narrow screen.</p><div class="work-plot" tabindex="0" role="region" aria-label="${esc(title)} diagram"></div><p class="fig-readout" role="status"></p>`;
  return { ...f, plot: f.body.querySelector<HTMLElement>('.work-plot')!, readout: f.body.querySelector<HTMLElement>('.fig-readout')! };
}
function select(parent: HTMLElement, label: string, options: [string, string][], change: () => void): HTMLSelectElement {
  const wrap = document.createElement('label'); wrap.textContent = label + ' ';
  const control = document.createElement('select');
  control.innerHTML = options.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('');
  wrap.append(control); parent.append(wrap); control.addEventListener('change', change); return control;
}
const cumulate = (terms: M.C[]): M.C[] => {
  const out: M.C[] = [{ re: 0, im: 0 }];
  for (const z of terms) out.push(M.add(out[out.length - 1], z));
  return out;
};

export function latticeWorkbench(host: HTMLElement): void {
  const f = frame(host, 'An ideal is an orbit of six associates', 'Exact integer arithmetic in ℤ[ω]. The gold orbit consists of unit multiples of the selected point. Green marks its primary representative when it is coprime to 3. Factoring here is finite trial division.');
  const primes = M.primeIdeals(108);
  const a = slider(f.controls, 'a', { min: -6, max: 6, step: 1, value: 3 }, draw);
  const b = slider(f.controls, 'b', { min: -6, max: 6, step: 1, value: 1 }, draw);
  function draw() {
    const z = { a: +a.value, b: +b.value }, p = M.primary(z);
    const point = (w: M.E) => ({ x: 350 + 25 * (w.a - w.b / 2), y: 155 - 25 * Math.sqrt(3) * w.b / 2 });
    let s = ln(65, 155, 635, 155) + ln(350, 15, 350, 295);
    for (let i = -10; i <= 10; i++) for (let j = -6; j <= 6; j++) {
      const v = point({ a: i, b: j });
      if (v.x > 30 && v.x < 670) s += dot(v.x, v.y, 1.8, 'var(--dim)');
    }
    for (const u of M.units) { const v = point(M.em(z, u)); s += dot(v.x, v.y, 6, gold); }
    if (p) { const v = point(p); s += dot(v.x, v.y, 7, green) + txt(v.x, v.y - 13, 'primary', green); }
    const v = point(z); s += dot(v.x, v.y, 3, blue) + txt(22, 20, 'Im', blue, 'start') + txt(660, 173, 'Re');
    f.plot.innerHTML = svg(s, 'Eisenstein lattice with six associates and primary representative');
    const n = M.en(z);
    const fs = p ? M.factor(p, primes) : [];
    f.readout.textContent = `${eis(z)} · norm ${n}. ` + (!n ? 'The zero element is outside the nonzero-ideal family.' : !p ? 'Divisible by the prime above 3: no primary generator ≡ 1 mod 3; excluded from this family.' : `Primary: ${eis(p)}. Ideal factorization: ${fs.length ? fs.map(x => `(${eis(x.p)})${x.power > 1 ? `^${x.power}` : ''} [N=${M.en(x.p)}]`).join(' × ') : 'unit ideal'}.`);
  }
  draw();
}

export function characterWorkbench(host: HTMLElement): void {
  const f = frame(host, 'Sextic residues become Fourier vectors', 'For p = 7 this is the paper’s local symbol at π = 1 + 3ω, with ω ↦ 2 and 1 + ω ↦ 3. Other primes use the displayed primitive-root convention. Complex sums are evaluated in floating point.');
  const pControl = select(f.controls, 'Prime p', [7, 13, 19, 31, 37].map(p => [String(p), String(p)]), () => { frequency.max = String(+pControl.value - 1); frequency.value = String(Math.min(+frequency.value, +frequency.max)); draw(); });
  const frequency = slider(f.controls, 'Fourier frequency a', { min: 0, max: 6, step: 1, value: 1 }, draw);
  function draw() {
    const p = +pControl.value, a = +frequency.value;
    frequency.nextElementSibling!.textContent = String(a);
    const { generator, exponents } = M.finiteCharacter(p), terms = M.gauss(p, a), points = cumulate(terms), last = points.at(-1)!;
    const size = Math.max(2, ...points.map(z => Math.hypot(z.re, z.im))), scale = 110 / size;
    let s = txt(170, 22, 'χ on the sixth roots', gold) + txt(500, 22, 'Σ χ(x) e(ax/p)', green);
    s += ln(50, 155, 290, 155) + ln(170, 40, 170, 270) + ln(385, 155, 635, 155) + ln(500, 40, 500, 270);
    for (let k = 0; k < 6; k++) { const z = M.phase(k * Math.PI / 3); s += dot(170 + 85 * z.re, 155 - 85 * z.im, 5, gold) + txt(170 + 110 * z.re, 159 - 110 * z.im, `ζ₆^${k}`); }
    s += linePath(points, 500, 155, scale, green) + dot(500 + last.re * scale, 155 - last.im * scale, 5, blue);
    f.plot.innerHTML = svg(s, 'Sextic character values and cumulative Gauss sum vectors') + `<div class="residue-table">${exponents.map((k, x) => `<span><b>${x}</b>${k < 0 ? '0' : `ζ₆^${k}`}</span>`).join('')}</div>`;
    f.readout.textContent = `Generator g = ${generator}; χ(g) = exp(πi/3). τₐ = ${complex(last)}; |τₐ|² = ${fixed(M.norm2(last))}. ${a ? `The exact identity is |τₐ|² = p = ${p}.` : 'At a = 0 the nontrivial character sums to zero.'} χ(0) = 0; nonunits are never assigned unit phases.`;
  }
  draw();
}

export function familyWorkbench(host: HTMLElement): void {
  const f = frame(host, 'Compute the smoothed ideal sum itself', 'This computes genuine sextic symbols and ideal Möbius weights for ν = 1, excluding primes above 2 and 3. The finite selection of rows is not the full mean square of Proposition 3.1. Gold bars are three added sixth-power rows.');
  const D = slider(f.controls, 'Norm scale D', { min: 8, max: 90, step: 1, value: 40 }, draw);
  const primes = M.primeIdeals(19).filter(p => M.en(p) % 6 === 1).slice(0, 3);
  const regular = [{ a: 1, b: 0 }, { a: 0, b: 1 }, ...M.ideals(25).filter(z => M.en(z) > 1).slice(0, 12)];
  const rows = [...regular, ...primes.map(p => M.epow(p, 6))];
  function draw() {
    const result = M.family(+D.value, rows), values = result.sums.map(M.norm2), max = Math.max(1, ...values);
    let s = ln(45, 250, 665, 250), energy = 0;
    for (const tick of [0, .5, 1]) s += ln(45, 250 - tick * 190, 665, 250 - tick * 190, 'var(--line)', '3 5') + txt(39, 254 - tick * 190, fixed(max * tick, 1), 'var(--muted)', 'end');
    values.forEach((v, i) => {
      energy += v;
      const x = 55 + i * 590 / values.length, h = 190 * v / max, special = i >= regular.length;
      s += `<rect x="${x}" y="${250 - h}" width="${490 / values.length}" height="${h}" fill="${special ? gold : green}"><title>u=${esc(eis(rows[i]))}; Nu=${M.en(rows[i])}; A=${complex(result.sums[i])}</title></rect>` + txt(x + 8, 270, special ? `p${i - regular.length + 1}⁶` : i === 0 ? '1' : String(i + 1));
    });
    s += txt(50, 25, '|Aᵤ(D)|²', green, 'start');
    f.plot.innerHTML = svg(s, 'Squared magnitudes of actual finite smoothed ideal sums') + `<div class="study-table"><table class="history"><thead><tr><th>Prime generator p</th><th>N(p⁶)</th><th>A₁ − Aₚ⁶</th><th>Sum of omitted terms</th></tr></thead><tbody>${primes.map((p, i) => `<tr><td>${eis(p)}</td><td>${M.en(p) ** 6}</td><td>${fixed(result.sums[0].re - result.sums[regular.length + i].re)}</td><td>${fixed(result.missing(p).re)}</td></tr>`).join('')}</tbody></table></div>`;
    f.readout.textContent = `${result.terms} squarefree ideals in the window D < N𝔫 < 2D. A₁ = ${complex(result.sums[0])}. Selected-row energy = ${fixed(energy)}. Each sixth-power row agrees with A₁ after removing precisely the ideals divisible by (p); these large-norm rows lie outside the small ordinary-row sample.`;
  }
  draw();
}

export function poissonWorkbench(host: HTMLElement): void {
  const f = frame(host, 'Poisson summation exchanges two lattices', 'An explicitly computable Gaussian example on the same Eisenstein lattice, not Kubota’s cubic theta function. Both sums are truncated to |m|, |n| ≤ 12. Agreement is a numerical check; the lattice identity is exact for the infinite sums.');
  const t = slider(f.controls, 'Gaussian parameter t', { min: .4, max: 2.5, step: .01, value: 1 }, draw);
  function draw() {
    const v = +t.value, sum = M.gaussianPoisson(v);
    let s = txt(175, 20, 'Λ: exp(−πt|v|²)', green) + txt(520, 20, 'Λ*: exp(−π|ξ|²/t)', gold);
    for (let m = -5; m <= 5; m++) for (let n = -5; n <= 5; n++) {
      const ax = m - n / 2, ay = n * Math.sqrt(3) / 2, bx = m, by = (m + 2 * n) / Math.sqrt(3);
      const av = Math.exp(-Math.PI * v * (ax * ax + ay * ay)), bv = Math.exp(-Math.PI / v * (bx * bx + by * by));
      if (Math.abs(ax) < 4 && Math.abs(ay) < 3.5) s += dot(175 + 35 * ax, 155 - 35 * ay, 1.3 + 12 * Math.sqrt(av), green);
      if (Math.abs(bx) < 4 && Math.abs(by) < 3.5) s += dot(520 + 35 * bx, 155 - 35 * by, 1.3 + 12 * Math.sqrt(bv), gold);
    }
    f.plot.innerHTML = svg(s, 'Gaussian weights on the Eisenstein lattice and its dual');
    f.readout.textContent = `covol(Λ) = √3/2. Direct sum = ${sum.direct.toFixed(12)}; normalized dual sum = ${sum.dual.toFixed(12)}; discrepancy ${Math.abs(sum.direct - sum.dual).toExponential(2)}. Narrowing one Gaussian broadens its Fourier transform.`;
  }
  draw();
}

export function cubesWorkbench(host: HTMLElement): void {
  const f = frame(host, 'Completion can hide cancellation; inversion recovers the signal', 'Exact finite convolution identity, displayed with floating-point complex coefficients on ordinary integers. The paper uses ideals and automorphic coefficients. Our aₘ = exp(imφ)/√m and multiplicative w(b) = bⁱφ isolate the cube-divisor algebra.');
  const X = slider(f.controls, 'Cutoff X', { min: 8, max: 216, step: 1, value: 80 }, draw);
  const angle = slider(f.controls, 'Phase φ', { min: 0, max: 6.2, step: .05, value: 1.5 }, draw);
  function draw() {
    const r = M.cubeModel(+X.value, +angle.value), a = cumulate(r.completion), b = cumulate(r.inversion);
    const size = Math.max(1, ...a.concat(b).map(z => Math.hypot(z.re, z.im))), scale = 105 / size;
    let s = txt(175, 22, 'Add cube-divisor contributions', gold) + txt(520, 22, 'Möbius-weighted recovery', green);
    for (const center of [175, 520]) s += ln(center - 130, 160, center + 130, 160) + ln(center, 40, center, 280);
    s += linePath(a, 175, 160, scale, gold) + linePath(b, 520, 160, scale, green);
    for (const [points, cx, color] of [[a, 175, gold], [b, 520, green]] as const) points.slice(1).forEach((z, i) => { s += dot(cx + z.re * scale, 160 - z.im * scale, 3, color, `divisor ${i + 1}: cumulative ${complex(z)}`); });
    f.plot.innerHTML = svg(s, 'Complex vector sums for cube completion and Möbius inversion');
    f.readout.textContent = `P(X) = ${complex(r.original)}; T(X) = ${complex(r.completed)}. Inversion gives ${complex(r.inverted)}; residual ${Math.hypot(r.original.re - r.inverted.re, r.original.im - r.inverted.im).toExponential(2)}. A bound on the completed vector alone cannot isolate its first summand.`;
  }
  draw();
}

export function quadraticWorkbench(host: HTMLElement): void {
  const f = frame(host, 'The character drops from order six to order two', 'Left: exact exponent arithmetic on units; at nonunits every character factor is zero. Right: a finite Gram matrix for quadratic characters at primes 7, 11, 13, 17, 19, 23, sampled on ordinary integers. It illustrates the operator question, not the number-field large-sieve theorem.');
  const k = slider(f.controls, 'Sextic exponent k', { min: 0, max: 5, step: 1, value: 1 }, draw);
  const length = slider(f.controls, 'Sample length L', { min: 6, max: 100, step: 1, value: 36 }, draw);
  function draw() {
    const exponent = +k.value, p = [7, 11, 13, 17, 19, 23];
    const rows = p.map(q => Array.from({ length: +length.value }, (_, i) => { const v = M.powmod((i + 1) % q, (q - 1) / 2, q); return v === q - 1 ? -1 : v; }));
    const gram = rows.map(a => rows.map(b => a.reduce((sum, v, i) => sum + v * b[i], 0)));
    const bound = Math.max(...gram.map(r => r.reduce((s, v) => s + Math.abs(v), 0))), frobenius = gram.reduce((s, r, i) => s + r[i], 0);
    let s = txt(170, 25, 'χ⁻¹ · χ⁻² = χ³', green);
    for (let j = 0; j < 6; j++) { const z = M.phase(j * Math.PI / 3); s += dot(170 + 80 * z.re, 153 - 80 * z.im, j === exponent ? 9 : 4, j === exponent ? gold : 'var(--dim)'); }
    s += txt(170, 278, `χ³ = (−1)^${exponent} = ${(-1) ** exponent}`, gold);
    gram.forEach((row, i) => row.forEach((v, j) => {
      s += `<rect x="${385 + j * 40}" y="${45 + i * 36}" width="38" height="34" fill="${v < 0 ? red : green}" fill-opacity="${.06 + .65 * Math.abs(v) / +length.value}"/>` + txt(404 + j * 40, 67 + i * 36, String(v), 'var(--text)');
    }));
    s += txt(505, 25, 'G = C Cᵀ', green);
    f.plot.innerHTML = svg(s, 'Sextic-to-quadratic phase identity and finite quadratic-character Gram matrix');
    f.readout.textContent = `For all coefficient vectors a, ‖Ca‖² ≤ ‖G‖op ‖a‖². This finite matrix has ‖G‖op ≤ ${bound} by absolute row sums, versus the cruder Frobenius bound ${frobenius}. Correlations are visible off the diagonal. The paper needs a uniform analytic bound over expanding arithmetic families.`;
  }
  draw();
}

export function recursionWorkbench(host: HTMLElement): void {
  const f = frame(host, 'Watch the admissible scale shrink', 'Logarithmic exponents: H = Dʰ, X = Dˣ, F = Dᶠ, D > 1. The staircase iterates the worst-case exponent bound h ↦ h − 2κ, not an actual sequence of all arithmetic transfer states. The one-step ledger retains the auxiliary range F.');
  const h = slider(f.controls, 'h = logᴰ H', { min: .1, max: 1.8, step: .05, value: 1.2 }, draw);
  const x = slider(f.controls, 'x = logᴰ X', { min: .3, max: 2, step: .05, value: 1.4 }, draw);
  const fExp = slider(f.controls, 'f = logᴰ F', { min: 0, max: .6, step: .05, value: .2 }, draw);
  const k = slider(f.controls, 'κ', { min: .05, max: .3, step: .01, value: .1 }, draw);
  function draw() {
    const H = +h.value, X = +x.value, F = +fExp.value, K = +k.value, S = X + F;
    const valid = Math.round((S - H - K) * 1000) >= 0, cutoff = Math.min(X, 2 * X - 2 * H) / 3;
    const b = Math.max(0, cutoff) + .025, L = X - 3 * b, hp = H - 3 * b - 2 * F, sp = L;
    let s = ln(55, 255, 655, 255) + txt(46, 30, 'logᴰ H', green, 'start');
    const steps = Math.ceil(H / (2 * K));
    if (valid) for (let i = 0; i < steps; i++) {
      const a = Math.max(0, H - 2 * K * i), next = Math.max(0, H - 2 * K * (i + 1));
      const left = 60 + 585 * i / steps, right = 60 + 585 * (i + 1) / steps;
      s += ln(left, 255 - a * 115, right, 255 - a * 115, green) + ln(right, 255 - a * 115, right, 255 - next * 115, green);
    }
    s += txt(350, 290, valid ? `At most ${steps} worst-case reductions to H ≤ 1` : 'Outside the induction hypothesis', valid ? green : red);
    f.plot.innerHTML = svg(s, 'Worst-case contraction of the admissible row exponent') + `<div class="study-table"><table class="history"><tbody><tr><th>Admissibility</th><td>h ≤ x + f − κ: ${H.toFixed(2)} ≤ ${(S - K).toFixed(2)} · ${valid ? 'yes' : 'no'}</td></tr><tr><th>logᴰ Hc</th><td>min(x, 2x − 2h)/3 = ${cutoff.toFixed(4)}</td></tr><tr><th>Illustrative remainder divisor</th><td>logᴰ Nb = ${b.toFixed(4)}; logᴰ L = ${L.toFixed(4)}</td></tr><tr><th>Transferred upper bounds</th><td>${!valid ? 'Outside the induction hypothesis: no transfer estimate is asserted.' : L <= 0 ? 'L ≤ 1: the smooth support is in a bounded range, treated by counting; norm-one terms need not vanish.' : hp < 0 ? 'The H′ upper bound is below 1: no nontrivial recursive range H′ ≥ 1 is available; use the bounded base treatment.' : `h′ ≤ ${hp.toFixed(4)}; choose σ′ = logᴰ Σ′ = ${sp.toFixed(4)}. Then h′ − σ′ = ${(hp - sp).toFixed(4)} ≤ h − σ = ${(H - S).toFixed(4)}.`}</td></tr></tbody></table></div>`;
    f.readout.textContent = valid ? `The hypothesis survives the transfer and H′ < D^(−2κ)H. A finite induction controls the tail. Smaller κ means more stages and potentially more smooth-weight derivatives; the implicit constants are not uniform as κ → 0.` : 'The source estimate is unavailable for this choice: H > XF D^(−κ). No contraction or bound is inferred.';
  }
  draw();
}

export function mellinWorkbench(host: HTMLElement): void {
  const f = frame(host, 'Choose a weight that cannot hide the proposed zero', 'φ(t) = exp(4 − 1/((t−1)(2−t))) on 1 < t < 2, zero otherwise. The complex Mellin transform is midpoint quadrature with 400 nodes. Its positivity at the target is an exact analytic fact; continuation requires the smoothed cancellation bound for every weight.');
  const beta = slider(f.controls, 'Target Re ρ', { min: .92, max: .99, step: .001, value: .96 }, draw);
  const gamma = slider(f.controls, 'Target Im ρ', { min: 0, max: 30, step: .5, value: 14 }, draw);
  const tau = slider(f.controls, 'Probe Im s', { min: 0, max: 30, step: .5, value: 14 }, draw);
  const match = document.createElement('button'); match.textContent = 'Evaluate at s = ρ'; match.addEventListener('click', () => { tau.value = gamma.value; tau.nextElementSibling!.textContent = gamma.value; draw(); }); f.controls.append(match);
  function draw() {
    const B = +beta.value, G = +gamma.value, T = +tau.value;
    const points: M.C[] = [], positive: M.C[] = [];
    for (let i = 0; i <= 180; i++) {
      const t = 1 + i / 180, z = M.scale(M.phase((T - G) * Math.log(t)), M.bump(t) / t);
      points.push({ re: i / 180 * 610, im: z.re * 150 }); positive.push({ re: i / 180 * 610, im: z.im * 150 });
    }
    f.plot.innerHTML = svg(ln(45, 210, 655, 210) + linePath(points, 45, 210, 1, green) + linePath(positive, 45, 210, 1, gold) + txt(45, 270, 't = 1') + txt(655, 270, 't = 2') + txt(350, 25, 'Wρ(t) tˢ⁻¹: real (green), imaginary (gold)'), 'Mellin integrand aligned with or offset from a hypothetical zero');
    const value = M.mellin(B, T, B, G), at = M.mellin(B, G, B, G);
    f.readout.textContent = `Ŵρ(${B.toFixed(3)} + ${T.toFixed(1)}i) ≈ ${complex(value)}. At s = ρ the phases cancel: Ŵρ(ρ) = ∫φ(t)dt/t ≈ ${at.re.toFixed(8)} > 0. If L(ρ)=0 and M_W is holomorphic there, L(ρ)M_W(ρ)=Ŵρ(ρ) is impossible.`;
  }
  draw();
}

export function compensationWorkbench(host: HTMLElement): void {
  const f = frame(host, 'Three local terms cancel exactly', 'The main local cancellation of the long paper, §16.1. Here Q = 7 and w is real and positive. v = χₚ(u) ranges over nonzero sixth roots. Bad primes, nonunits, and the residual P*ₚ/Pₚ term require the paper’s separate estimates.');
  const k = slider(f.controls, 'v = ζ₆ᵏ', { min: 0, max: 5, step: 1, value: 1 }, draw);
  const w = slider(f.controls, 'Real w', { min: .05, max: 2, step: .01, value: .6 }, draw);
  function draw() {
    const v = M.phase(+k.value * Math.PI / 3), inverse = { re: v.re, im: -v.im }, q = 7 ** -Number(w.value);
    // (v^-1 − q) · W/(1−W) = q, W=vq. Compute the quotient,
    // rather than inserting q, so the displayed residual is independently formed.
    const W = M.scale(v, q), denom = { re: 1 - W.re, im: -W.im };
    const quotient = M.scale(M.times(W, { re: denom.re, im: -denom.im }), 1 / M.norm2(denom));
    const terms = [M.scale(inverse, -1), { re: inverse.re - q, im: inverse.im }, M.times({ re: inverse.re - q, im: inverse.im }, quotient)];
    const points = cumulate(terms), colors = [red, gold, green];
    let s = ln(175, 160, 525, 160) + ln(350, 30, 350, 290);
    for (let i = 0; i < 3; i++) s += linePath(points.slice(i, i + 2), 350, 160, 110, colors[i]);
    points.forEach((z, i) => { s += dot(350 + z.re * 110, 160 - z.im * 110, 4, i === 0 ? blue : colors[i - 1]); });
    f.plot.innerHTML = svg(s, 'Three local compensation vectors form a closed triangle') + `<div class="energy-ledger">${terms.map((z, i) => `<div><span>${['−v⁻¹', 'v⁻¹ − Q⁻ʷ', '(v⁻¹ − Q⁻ʷ) W/(1−W)'][i]}</span><b class="small-value">${complex(z)}</b></div>`).join('')}</div>`;
    f.readout.textContent = `W = v Q^(−w), |W| = ${q.toFixed(4)} < 1. Sum = ${complex(points.at(-1)!)}; residual norm ${Math.sqrt(M.norm2(points.at(-1)!)).toExponential(2)}. The phase is v⁻¹ = conjugate(v), not v. This exact cancellation removes a leading contribution, leaving a residual that still needs a bound.`;
  }
  draw();
}

export function witnessesWorkbench(host: HTMLElement): void {
  const f = frame(host, 'One row must satisfy both large-value tests', 'A finite model with actual Dirichlet polynomials over six characters modulo 7 and 24 heights. I = Σ μ(n)χ(n)n^(−½−it), P = Σ χ(n)n^(−½−it), n ≤ 18. This is a counting exercise; these are not the long paper’s tuned detector polynomials.');
  const inverse = slider(f.controls, 'Inverse threshold A', { min: .2, max: 5, step: .1, value: 2 }, draw);
  const plain = slider(f.controls, 'Plain threshold B', { min: .2, max: 5, step: .1, value: 2 }, draw);
  const { exponents } = M.finiteCharacter(7);
  const samples = Array.from({ length: 144 }, (_, row) => {
    const r = Math.floor(row / 24), t = (row % 24) / 2;
    let I = { re: 0, im: 0 }, P = { re: 0, im: 0 };
    for (let n = 1; n <= 18; n++) if (n % 7) {
      const z = M.scale(M.phase(r * exponents[n % 7] * Math.PI / 3 - t * Math.log(n)), 1 / Math.sqrt(n));
      P = M.add(P, z); I = M.add(I, M.scale(z, M.mu(n)));
    }
    return { a: Math.sqrt(M.norm2(I)), b: Math.sqrt(M.norm2(P)), r, t };
  });
  function draw() {
    const A = +inverse.value, B = +plain.value, max = Math.ceil(Math.max(5, ...samples.flatMap(s => [s.a, s.b])));
    let both = 0, nA = 0, nB = 0, m2 = 0, m4 = 0;
    let s = ln(50, 260, 650, 260) + ln(50, 30, 50, 260) + ln(50 + 600 * A / max, 30, 50 + 600 * A / max, 260, gold, '4 4') + ln(50, 260 - 230 * B / max, 650, 260 - 230 * B / max, gold, '4 4');
    for (let tick = 0; tick <= max; tick++) {
      s += txt(50 + 600 * tick / max, 277, String(tick)) + txt(40, 264 - 230 * tick / max, String(tick), 'var(--muted)', 'end');
    }
    for (const v of samples) {
      const hitA = v.a >= A, hitB = v.b >= B; nA += +hitA; nB += +hitB; both += +(hitA && hitB); m2 += v.a ** 2; m4 += v.b ** 4;
      s += dot(50 + 600 * v.a / max, 260 - 230 * v.b / max, hitA && hitB ? 4 : 2.5, hitA && hitB ? green : 'var(--dim)', `χ^${v.r}, t=${v.t}: |I|=${v.a.toFixed(3)}, |P|=${v.b.toFixed(3)}`);
    }
    s += txt(350, 294, '|I(χ,t)|', green) + txt(55, 18, '|P(χ,t)|', green, 'start');
    f.plot.innerHTML = svg(s, 'Simultaneous large inverse and plain Dirichlet polynomial values');
    f.readout.textContent = `${nA} rows pass the inverse test; ${nB} pass the plain test; ${both} pass both at the same (χ,t). Moment bounds: #joint ≤ min(144, Σ|I|²/A², Σ|P|⁴/B⁴) = ${Math.min(144, m2 / A ** 2, m4 / B ** 4).toFixed(2)}. Marginal counts alone do not justify multiplying probabilities.`;
  }
  draw();
}

export function certificateWorkbench(host: HTMLElement): void {
  const f = frame(host, 'An exact certificate behind the endpoint saving', 'Long paper, Lemma 20.2, equation (20.9). The heatmap samples −E*; the algebraic decomposition, not the sampled colors, proves positivity everywhere. δ here is the lemma’s local parameter, not the continuation gap.');
  const x = slider(f.controls, 'x', { min: 0, max: .5, step: .005, value: .25 }, draw);
  const d = slider(f.controls, 'δ / (5/6)', { min: 0, max: 1, step: .005, value: .5 }, draw);
  let heat = '';
  for (let i = 0; i < 48; i++) for (let j = 0; j < 28; j++) {
    const e = -M.endpoint((i + .5) / 96, (j + .5) / 28 * 5 / 6).E;
    heat += `<rect x="${70 + i * 11.5}" y="${35 + (27 - j) * 7.5}" width="12" height="8" fill="${green}" fill-opacity="${Math.min(.95, .08 + Math.sqrt(e) * 2.4)}"/>`;
  }
  function draw() {
    const X = +x.value, D = +d.value * 5 / 6, r = M.endpoint(X, D);
    f.plot.innerHTML = svg(heat + dot(70 + X * 1104, 245 - D / (5 / 6) * 210, 6, gold) + txt(70, 270, '0') + txt(622, 270, 'x = ½') + txt(45, 245, '0') + txt(45, 40, '5/6') + txt(350, 18, 'Positive saving −E*(x,δ)', green), 'Endpoint exponent saving across the full admissible rectangle');
    f.readout.textContent = `δ = ${D.toFixed(6)}; −E* = ${(-r.E).toFixed(8)}. Certificate/(10368vJ) = ${r.certificate.toFixed(8)}. Positive-square block = ${r.square.toFixed(4)}; nonnegative remainder = ${r.remainder.toFixed(4)}. The analytic lower bound is 49/440640 ≈ ${(49 / 440640).toFixed(8)} > 1/10000.`;
  }
  draw();
}

export function densityWorkbench(host: HTMLElement): void {
  const f = frame(host, 'A zero-density exponent is a different kind of progress', 'Guth–Maynard, Theorem 1.2 (arXiv v2, April 2026). This plots exponents of asymptotic bounds, with o(1) losses suppressed. It is not a zero count or a comparison of unspecified constants; other bounds may improve parts of the range.');
  const sigma = slider(f.controls, 'σ', { min: .7, max: .87, step: .005, value: .75 }, draw);
  function draw() {
    const s = +sigma.value, gm = 15 * (1 - s) / (3 + 5 * s), old = Math.min(3 * (1 - s) / (2 - s), 3 * (1 - s) / (3 * s - 1));
    let plot = ln(70, 250, 650, 250);
    for (const tick of [.2, .4, .6]) plot += ln(70, 250 - 270 * tick, 650, 250 - 270 * tick, 'var(--line)', '3 5') + txt(58, 254 - 270 * tick, tick.toFixed(1), 'var(--muted)', 'end');
    const curves = [green, gold].map(color => ({ color, points: '' }));
    for (let i = 0; i <= 120; i++) {
      const t = .7 + .17 * i / 120;
      const values = [15 * (1 - t) / (3 + 5 * t), Math.min(3 * (1 - t) / (2 - t), 3 * (1 - t) / (3 * t - 1))];
      curves.forEach((c, j) => { c.points += `${70 + 580 * i / 120},${250 - 270 * values[j]} `; });
    }
    plot += curves.map(c => `<polyline points="${c.points}" fill="none" stroke="${c.color}" stroke-width="2"/>`).join('');
    plot += ln(70 + 580 * (s - .7) / .17, 35, 70 + 580 * (s - .7) / .17, 250, blue, '3 3');
    plot += txt(70, 275, '.70') + txt(650, 275, '.87') + txt(350, 300, 'σ') + txt(350, 20, 'Exponent of T: Guth–Maynard (green), classical minimum (gold)');
    f.plot.innerHTML = svg(plot, 'Comparison of zero density exponents near three quarters');
    f.readout.textContent = `σ = ${s.toFixed(3)}: N(σ,T) ≤ T^(${gm.toFixed(6)} + o(1)), compared with the displayed classical exponent ${old.toFixed(6)}. At σ = 3/4 these are 5/9 and 3/5. A positive power bound permits exceptions; zero-free means none.`;
  }
  draw();
}

export const notationHtml = `<details class="proof-detail"><summary>Notation desk · the same letter can have different roles</summary><div class="study-table"><table class="history"><tbody><tr><th>ω in the ring</th><td>${tex`e^{2\pi i/3}`}; in the final gap figure ω instead denotes a small loss.</td></tr><tr><th>D, H, X, F</th><td>Ideal size, row range, column range, auxiliary range. ${tex`\Sigma=XF`}, not just X.</td></tr><tr><th>ϑ, κ, ε</th><td>Extra averaging, induction margin, arbitrarily small exponent loss. Constants may depend on them.</td></tr><tr><th>β*</th><td>Supremum across a family of zero real parts; it need not be attained.</td></tr><tr><th>δ</th><td>A continuation gain in one argument; a separate local parameter in Lemma 20.2. Never identify the two.</td></tr><tr><th>${tex`A\ll_{\nu,W,\varepsilon} B`}</th><td>There is a constant depending on the subscripted data. It does not mean A ≤ B with constant 1.</td></tr></tbody></table></div>${texBlock`\forall\varepsilon>0\ \forall W\ \exists C_{\nu,W,\varepsilon}\ \forall D\ge1:\quad |A_1(D)|\le C_{\nu,W,\varepsilon}D^{11/12+\varepsilon}.`}</details>`;
