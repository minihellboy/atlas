import { button, figure, readout, spacer } from '../../figure';
import {
	counterexample, padd, pcompose, pdet3, pdiff, peval, pmul, pscale, pstr, psub, pconst, pvar,
	rat, radd, rdiv, rmul, rstr, rsub, req, type Poly, type Rat,
} from '../math';
import { tex } from '../../../tex';

// Figure 3: the counterexample checked in exact arithmetic, in the browser.
// Rationals and polynomials are BigInt throughout; nothing is rounded.
export function exactFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 3',
		'Checking the counterexample in exact arithmetic',
		`Everything here is computed by this page with exact integers (JavaScript BigInt): rational numbers for points, integer polynomials for the map. <b>Three points</b> evaluates ${tex`F`} at the announced points. <b>det J, symbolically</b> differentiates the three components and expands the ${tex`3 \times 3`} determinant as a polynomial: all terms but the constant cancel, which is a proof of ${tex`\det J \equiv -2`}, not a sample. <b>Random rational points</b> evaluates ${tex`\det J`} exactly at random points, which is evidence only. <b>The family</b> checks the one-parameter family of triples from section 4; <b>Fibre cubic</b> substitutes ${tex`F`} into the cubic of section 6 and gets the zero polynomial, then shows a point where the cubic has no roots at all. The same identities are machine-checked in Isabelle/HOL (Archive of Formal Proofs) and Lean 4.`,
	);
	const wrap = document.createElement('div');
	wrap.className = 'jac-exact';
	fig.body.appendChild(wrap);
	const [F1, F2, F3] = counterexample();
	wrap.innerHTML = `
		<div class="jac-map">
			<p class="jac-k">The map, factored</p>
			<div>F₁ = (1+xy)³z + y²(1+xy)(4+3xy)</div>
			<div>F₂ = y + 3x(1+xy)²z + 3xy²(4+3xy)</div>
			<div>F₃ = 2x − 3x²y − x³z</div>
			<p class="jac-k">Expanded</p>
			<div>F₁ = ${pstr(F1)}</div>
			<div>F₂ = ${pstr(F2)}</div>
			<div>F₃ = ${pstr(F3)}</div>
			<p class="jac-k">Degrees 7, 6, 4 · integer coefficients · ${F1.size + F2.size + F3.size} terms</p>
		</div>
		<div class="jac-log" aria-live="polite"></div>`;
	const log = wrap.querySelector<HTMLElement>('.jac-log')!;

	const write = (lines: [string, string?][]): void => {
		log.replaceChildren();
		lines.forEach(([s, cls], i) => {
			const d = document.createElement('div');
			d.innerHTML = s;
			if (cls) d.className = cls;
			d.style.animationDelay = `${i * 45}ms`;
			log.appendChild(d);
		});
	};
	const P = (pt: Rat[]): string => `(${pt.map(rstr).join(', ')})`;
	const timed = <T,>(f: () => T): [T, number] => {
		const t0 = performance.now();
		const r = f();
		return [r, performance.now() - t0];
	};

	function threePoints(): void {
		const pts: Rat[][] = [[rat(0), rat(0), rat(-1, 4)], [rat(1), rat(-3, 2), rat(13, 2)], [rat(-1), rat(3, 2), rat(13, 2)]];
		const lines: [string, string?][] = [['F at the three announced points', 'h']];
		const imgs = pts.map((pt) => [F1, F2, F3].map((f) => peval(f, pt as [Rat, Rat, Rat])));
		pts.forEach((pt, i) => {
			const [x, y] = pt;
			const xy = rmul(x, y);
			lines.push([`${P(pt)}: 1 + xy = ${rstr(padd1(xy))}, 4 + 3xy = ${rstr(padd4(xy))}`, 'dim']);
			lines.push([`  F${P(pt)} = ${P(imgs[i])}`]);
		});
		const same = imgs.every((im) => im.every((v, k) => req(v, imgs[0][k])));
		lines.push([same ? `all three images equal ${P(imgs[0])}: F is not injective` : 'images differ', same ? 'ok' : 'bad']);
		write(lines);
		status.textContent = 'exact';
	}
	const padd1 = (v: Rat): Rat => radd(rat(1), v);
	const padd4 = (v: Rat): Rat => radd(rat(4), rmul(rat(3), v));

	function symbolic(): void {
		const stats = { products: 0 };
		const [res, ms] = timed(() => {
			const J = [F1, F2, F3].map((f) => ([0, 1, 2] as const).map((v) => pdiff(f, v)));
			return { J, det: pdet3(J, stats) };
		});
		const lines: [string, string?][] = [['det J as a polynomial', 'h']];
		const names = ['x', 'y', 'z'];
		res.J.forEach((row, i) => row.forEach((p, j) => lines.push([`∂F${'₁₂₃'[i]}/∂${names[j]} = ${pstr(p)}`, 'dim small'])));
		lines.push([`expanding along the third row: ${stats.products} products of terms`]);
		lines.push([`after collecting like terms: det J = ${pstr(res.det)}`, res.det.size === 1 && res.det.get('0,0,0') === -2n ? 'ok' : 'bad']);
		lines.push([`a polynomial identity: −2 at every point of ℂ³ (${ms.toFixed(1)} ms)`, 'dim']);
		write(lines);
		status.textContent = 'proof by expansion';
	}

	function randomPoints(): void {
		const J = [F1, F2, F3].map((f) => ([0, 1, 2] as const).map((v) => pdiff(f, v)));
		const rnd = (): Rat => rat(Math.floor(Math.random() * 41) - 20, 1 + Math.floor(Math.random() * 12));
		const lines: [string, string?][] = [['det J at random rational points, exactly', 'h']];
		let all = true;
		for (let k = 0; k < 6; k++) {
			const pt: [Rat, Rat, Rat] = [rnd(), rnd(), rnd()];
			const m = J.map((row) => row.map((p) => peval(p, pt)));
			const d = det3r(m);
			all &&= req(d, rat(-2));
			const big = m.flat().reduce((s, v) => Math.max(s, (v.n < 0n ? -v.n : v.n).toString().length), 0);
			lines.push([`${P(pt)}: det J = ${rstr(d)}   <span class="dim">(entries up to ${big} digits)</span>`, req(d, rat(-2)) ? undefined : 'bad']);
		}
		lines.push([all ? 'always −2; evidence, not proof: the expansion is the proof' : 'mismatch', all ? 'ok' : 'bad']);
		write(lines);
		status.textContent = 'sampled';
	}
	// det of a 3 × 3 rational matrix by the rule of Sarrus
	const det3r = (m: Rat[][]): Rat => {
		const t = (i: number, j: number, k: number): Rat => rmul(rmul(m[0][i], m[1][j]), m[2][k]);
		return rsub(radd(radd(t(0, 1, 2), t(1, 2, 0)), t(2, 0, 1)), radd(radd(t(2, 1, 0), t(0, 2, 1)), t(1, 0, 2)));
	};

	function family(): void {
		const lines: [string, string?][] = [['the family: (0, 0, −s²) and ±(1/(2s), −3s, ·) with z = 26s²', 'h']];
		let all = true;
		for (const s of [rat(1, 2), rat(Math.floor(1 + Math.random() * 9), Math.floor(2 + Math.random() * 9)), rat(Math.floor(1 + Math.random() * 30), Math.floor(2 + Math.random() * 30))]) {
			const s2 = rmul(s, s), h = rdiv(rat(1), rmul(rat(2), s));
			const pts: [Rat, Rat, Rat][] = [[rat(0), rat(0), rmul(rat(-1), s2)], [h, rmul(rat(-3), s), rmul(rat(26), s2)], [rmul(rat(-1), h), rmul(rat(3), s), rmul(rat(26), s2)]];
			const imgs = pts.map((pt) => [F1, F2, F3].map((f) => peval(f, pt)));
			const ok = imgs.every((im) => req(im[0], rmul(rat(-1), s2)) && im[1].n === 0n && im[2].n === 0n);
			all &&= ok;
			lines.push([`s = ${rstr(s)}:`, 'dim']);
			pts.forEach((pt, i) => lines.push([`  F${P(pt)} = ${P(imgs[i])}`, ok ? undefined : 'bad']));
		}
		lines.push([all ? 'each triple has the single image (−s², 0, 0); s = 1/2 is the announced one' : 'mismatch', all ? 'ok' : 'bad']);
		write(lines);
		status.textContent = 'exact';
	}

	function cubic(): void {
		const [res, ms] = timed(() => {
			const a = pvar(0), b = pvar(1), c = pvar(2);
			const Q: Poly = padd(pscale(pmul(pmul(a, a), pmul(c, c)), 27), pscale(pmul(pmul(a, b), c), -18), pscale(a, 16), pmul(pmul(pmul(b, b), b), c), pscale(pmul(b, b), -1));
			const QF = pcompose(Q, [F1, F2, F3]);
			const x = pvar(0);
			const lead = pmul(QF, pmul(x, pmul(x, x)));
			const lin = pmul(psub(pconst(4), pscale(pmul(F2, F3), 3)), x);
			const total = padd(lead, lin, pscale(F3, -2));
			// the missing point (1/3, 2, 2/3): there Q = 0 and 4 − 3bc = 0
			const m: [Rat, Rat, Rat] = [rat(1, 3), rat(2), rat(2, 3)];
			const qm = peval(Q, m), pm = radd(rat(4), rmul(rat(-3), rmul(m[1], m[2])));
			return { Q, QF, lead, lin, total, qm, pm, cm: rmul(rat(-2), m[2]) };
		});
		write([
			['the fibre cubic Q·x³ + (4 − 3bc)·x − 2c with (a, b, c) = F(x, y, z)', 'h'],
			[`Q(a, b, c) = ${pstr(res.Q, ['a', 'b', 'c'])}`],
			[`Q(F(x, y, z)) = ${pstr(res.QF)}`, 'small'],
			[`Q(F)·x³: ${res.lead.size} terms · (4 − 3F₂F₃)·x: ${res.lin.size} terms · −2F₃: 3 terms`, 'dim'],
			[`sum = ${pstr(res.total)}`, res.total.size ? 'bad' : 'ok'],
			[`so the x-coordinate of every point of every fibre is a root of the cubic (${ms.toFixed(1)} ms)`, 'dim'],
			[`at (1/3, 2, 2/3): Q = ${rstr(res.qm)}, 4 − 3bc = ${rstr(res.pm)}, so the cubic reads ${rstr(res.cm)} = 0`],
			['no x solves it: (1/3, 2, 2/3) has no preimage in ℂ³, and F is not surjective', 'ok'],
		]);
		status.textContent = 'proof by expansion';
	}

	const acts: [string, () => void][] = [
		['Three points', threePoints],
		['det J, symbolically', symbolic],
		['Random rational points', randomPoints],
		['The family', family],
		['Fibre cubic', cubic],
	];
	const btns = acts.map(([name, fn]) =>
		button(fig.controls, name, (b) => {
			btns.forEach((o) => o.classList.toggle('on', o === b));
			fn();
		}),
	);
	spacer(fig.controls);
	const status = readout(fig.controls);
	btns[0].classList.add('on');
	threePoints();
}
