// The textbook quadratic 3SUM scan on a sorted array (pure, recorded step by step)

export interface ScanStep {
	i: number;
	lo: number;
	hi: number;
	sum: number;
}

export function threeSumScan(a: number[]): { steps: ScanStep[]; triples: [number, number, number][] } {
	const steps: ScanStep[] = [];
	const triples: [number, number, number][] = [];
	const n = a.length;
	for (let i = 0; i < n - 2; i++) {
		let lo = i + 1, hi = n - 1;
		while (lo < hi) {
			const sum = a[i] + a[lo] + a[hi];
			steps.push({ i, lo, hi, sum });
			if (sum === 0) {
				triples.push([i, lo, hi]);
				lo++;
				hi--;
			} else if (sum < 0) lo++;
			else hi--;
		}
	}
	return { steps, triples };
}

// All zero-sum triples by brute force, for checking
export function bruteTriples(a: number[]): [number, number, number][] {
	const out: [number, number, number][] = [];
	for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) for (let k = j + 1; k < a.length; k++) if (a[i] + a[j] + a[k] === 0) out.push([i, j, k]);
	return out;
}
