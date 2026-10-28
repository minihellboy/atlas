// Primes up to N by sieve, and the record (maximal) prime gaps (pure math)

export function primesUpTo(n: number): Int32Array {
	const composite = new Uint8Array(n + 1);
	const out: number[] = [];
	for (let i = 2; i <= n; i++) {
		if (composite[i]) continue;
		out.push(i);
		for (let j = i * i; j <= n; j += i) composite[j] = 1;
	}
	return Int32Array.from(out);
}

// [p, gap] for each gap p → p + gap larger than every earlier gap
export function recordGaps(primes: Int32Array): [number, number][] {
	const out: [number, number][] = [];
	let best = 0;
	for (let i = 0; i + 1 < primes.length; i++) {
		const g = primes[i + 1] - primes[i];
		if (g > best) {
			best = g;
			out.push([primes[i], g]);
		}
	}
	return out;
}
