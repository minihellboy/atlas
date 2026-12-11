// Finite arithmetic for the proof workbenches. Integer operations are exact
// on the bounded inputs exposed by the UI; complex embeddings use doubles.
export type C = { re: number; im: number };
export type E = { a: number; b: number };
export const add = (z: C, w: C): C => ({ re: z.re + w.re, im: z.im + w.im });
export const scale = (z: C, t: number): C => ({ re: z.re * t, im: z.im * t });
export const times = (z: C, w: C): C => ({ re: z.re * w.re - z.im * w.im, im: z.re * w.im + z.im * w.re });
export const phase = (t: number): C => ({ re: Math.cos(t), im: Math.sin(t) });
export const norm2 = (z: C): number => z.re ** 2 + z.im ** 2;
export const en = (z: E): number => z.a ** 2 - z.a * z.b + z.b ** 2;
export const em = (z: E, w: E): E => ({ a: (z.a * w.a - z.b * w.b) || 0, b: (z.a * w.b + z.b * w.a - z.b * w.b) || 0 });
export const units: E[] = [{ a: 1, b: 0 }, { a: 1, b: 1 }, { a: 0, b: 1 }, { a: -1, b: 0 }, { a: -1, b: -1 }, { a: 0, b: -1 }];
const mod = (a: number, n: number) => ((a % n) + n) % n;
export function primary(z: E): E | null {
  return units.map(u => em(z, u)).find(v => mod(v.a, 3) === 1 && mod(v.b, 3) === 0) ?? null;
}
export function quotient(z: E, p: E): E | null {
  const v = em(z, { a: p.a - p.b, b: -p.b }), n = en(p);
  return n > 0 && v.a % n === 0 && v.b % n === 0 ? { a: v.a / n, b: v.b / n } : null;
}
function residue(z: E, p: E): E {
  const v = em(z, { a: p.a - p.b, b: -p.b }), n = en(p);
  const q = em({ a: Math.round(v.a / n), b: Math.round(v.b / n) }, p);
  return { a: z.a - q.a, b: z.b - q.b };
}
export function epow(z: E, exponent: number, p?: E): E {
  let result: E = { a: 1, b: 0 }, base = p ? residue(z, p) : z;
  for (let k = exponent; k > 0; k = Math.floor(k / 2)) {
    if (k % 2) result = p ? residue(em(result, base), p) : em(result, base);
    if (k > 1) base = p ? residue(em(base, base), p) : em(base, base);
  }
  return result;
}
export function ideals(limit: number): E[] {
  const r = Math.ceil(Math.sqrt(4 * limit / 3)), out: E[] = [];
  for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
    const z = { a, b }, n = en(z);
    if (n && n <= limit && mod(a, 3) === 1 && mod(b, 3) === 0) out.push(z);
  }
  return out.sort((a, b) => en(a) - en(b) || a.a - b.a || a.b - b.b);
}
export function primeIdeals(limit: number): E[] {
  const primes: E[] = [];
  for (const z of ideals(limit)) if (en(z) > 1 && !primes.some(p => quotient(z, p))) primes.push(z);
  return primes;
}
export function factor(z: E, primes: E[]): { p: E; power: number }[] {
  let rest = z;
  const out: { p: E; power: number }[] = [];
  for (const p of primes) {
    let power = 0, q: E | null;
    while (en(rest) > 1 && (q = quotient(rest, p))) { rest = q; power++; }
    if (power) out.push({ p, power });
  }
  return out;
}
// χ_p(u) is represented by its exponent of exp(πi/3); -1 means zero.
export function sextic(u: E, p: E): number {
  if (quotient(u, p)) return -1;
  const r = epow(u, (en(p) - 1) / 6, p);
  const k = units.findIndex(v => quotient({ a: r.a - v.a, b: r.b - v.b }, p));
  if (k < 0) throw new Error('Sextic symbol requires a prime ideal away from 2 and 3');
  return k;
}
export const bump = (t: number): number => t > 1 && t < 2 ? Math.exp(4 - 1 / ((t - 1) * (2 - t))) : 0;
export function family(D: number, rows: E[]): { sums: C[]; terms: number; missing: (p: E) => C } {
  const primes = primeIdeals(2 * D);
  const columns = ideals(2 * D).map(n => ({ n, f: factor(n, primes) }))
    .filter(({ n, f }) => en(n) > D && en(n) % 2 !== 0 && f.every(x => x.power === 1))
    .map(({ n, f }) => ({ n, f, weight: (-1) ** f.length * bump(en(n) / D) }));
  return {
    terms: columns.length,
    sums: rows.map(u => columns.reduce((sum, { f, weight }) => {
      const exponents = f.map(({ p }) => sextic(u, p));
      return exponents.includes(-1) ? sum : add(sum, scale(phase(exponents.reduce((a, b) => a + b, 0) * Math.PI / 3), weight));
    }, { re: 0, im: 0 })),
    missing: p => ({ re: columns.reduce((s, c) => s + (quotient(c.n, p) ? c.weight : 0), 0), im: 0 }),
  };
}
export function powmod(a: number, k: number, p: number): number {
  let r = 1;
  for (; k; k = Math.floor(k / 2)) { if (k % 2) r = r * a % p; a = a * a % p; }
  return r;
}
export function finiteCharacter(p: number): { generator: number; exponents: number[] } {
  for (let g = 2; g < p; g++) {
    const seen = Array<number>(p).fill(-1); let x = 1;
    for (let k = 0; k < p - 1; k++) { seen[x] = k % 6; x = x * g % p; }
    if (seen.slice(1).every(k => k >= 0)) return { generator: g, exponents: seen };
  }
  throw new Error('No primitive root');
}
export function gauss(p: number, frequency: number): C[] {
  const { exponents } = finiteCharacter(p);
  return exponents.slice(1).map((k, i) => phase(k * Math.PI / 3 + 2 * Math.PI * frequency * (i + 1) / p));
}
export function gaussianPoisson(t: number, radius = 12): { direct: number; dual: number } {
  let direct = 0, dual = 0;
  for (let m = -radius; m <= radius; m++) for (let n = -radius; n <= radius; n++) {
    direct += Math.exp(-Math.PI * t * (m * m - m * n + n * n));
    dual += Math.exp(-Math.PI / t * (m * m + (m + 2 * n) ** 2 / 3));
  }
  return { direct, dual: dual * 2 / (Math.sqrt(3) * t) };
}
export function mu(n: number): number {
  let sign = 1;
  for (let p = 2; p * p <= n; p++) if (n % p === 0) {
    n /= p; sign *= -1;
    if (n % p === 0) return 0;
  }
  return n > 1 ? -sign : sign;
}
export function cubeModel(X: number, angle: number): { original: C; completed: C; inverted: C; completion: C[]; inversion: C[] } {
  const P = (x: number): C => {
    let sum: C = { re: 0, im: 0 };
    for (let n = 1; n <= Math.floor(x + 1e-10); n++) sum = add(sum, scale(phase(n * angle), 1 / Math.sqrt(n)));
    return sum;
  };
  const weight = (b: number) => scale(phase(angle * Math.log(b)), 1 / b);
  const terms = (x: number) => {
    const out: C[] = [];
    for (let b = 1; b ** 3 <= x + 1e-10; b++) out.push(times(weight(b), P(x / b ** 3)));
    return out;
  };
  const sum = (v: C[]) => v.reduce(add, { re: 0, im: 0 });
  const completion = terms(X), inversion: C[] = [];
  for (let d = 1; d ** 3 <= X; d++) inversion.push(scale(times(weight(d), sum(terms(X / d ** 3))), mu(d)));
  return { original: P(X), completed: sum(completion), inverted: sum(inversion), completion, inversion };
}
export function endpoint(x: number, delta: number) {
  const D = 3 - 17 * x / 9, P = 2 - 26 * x / 9 + 8 * x * x / 9;
  const J = (5 / 6 - delta) * D + delta * P;
  const R = 1 - delta + (5 / 6 - delta) * delta * P / (2 * J);
  const E = -1 / 48 + 2 * delta / 3 + x * delta / 6 - 13 / 16 * (1 - R);
  const y = .5 - x, v = 51 + 41 * y;
  const square = (3 + 5 * y) * ((4 * v * delta - 79) ** 2 + 49);
  const remainder = 4 * y * (4 * v * delta * ((1 + 3 * y) * (15 + 32 * y) * delta + 9 - 13 * y) + 265 + 3485 * y);
  return { E, J, R, square, remainder, certificate: (square + remainder) / (10368 * v * J) };
}
// Smooth Mellin transform of W_rho=t^(-rho) phi(t), using midpoint quadrature.
// At s=rho every term is a positive real number by construction.
export function mellin(sigma: number, tau: number, beta: number, gamma: number, steps = 400): C {
  let result: C = { re: 0, im: 0 };
  for (let k = 0; k < steps; k++) {
    const t = 1 + (k + .5) / steps;
    result = add(result, scale(phase((tau - gamma) * Math.log(t)), bump(t) * t ** (sigma - beta - 1) / steps));
  }
  return result;
}
