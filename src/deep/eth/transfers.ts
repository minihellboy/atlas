import { satisfies, type CNF } from './sat';

// A complete finite count oracle, deliberately limited to educational inputs.
export function prefixCounts(f: CNF): Map<string, number> {
	if (f.n > 16) throw new RangeError('The educational count tree is limited to 16 variables');
	const counts = new Map<string, number>();
	const visit = (prefix: string): number => {
		const count = prefix.length === f.n ? Number(satisfies(f, [...prefix].map(Number))) : visit(prefix + '0') + visit(prefix + '1');
		counts.set(prefix, count); return count;
	};
	visit(''); return counts;
}

// Enumerating ranks is a bijection onto satisfying assignments, so a uniform
// integer rank is an exact uniform satisfying assignment, without fair-coin bias.
export function unrank(counts: Map<string, number>, rank: number): string {
	if (!Number.isInteger(rank) || rank < 0 || rank >= counts.get('')!) throw new RangeError('Rank outside satisfying assignments');
	let prefix = '';
	while (counts.has(prefix + '0')) {
		const zeros = counts.get(prefix + '0')!;
		if (rank < zeros) prefix += '0';
		else { rank -= zeros; prefix += '1'; }
	}
	return prefix;
}

export function leafProbabilities(counts: Map<string, number>, weighted: boolean): Map<string, number> {
	const probabilities = new Map<string, number>();
	const visit = (prefix: string, probability: number): void => {
		if (!counts.get(prefix)) return;
		if (!counts.has(prefix + '0')) { probabilities.set(prefix, probability); return; }
		const children = [prefix + '0', prefix + '1'].filter((p) => counts.get(p)! > 0);
		children.forEach((p) => visit(p, probability * (weighted ? counts.get(p)! / counts.get(prefix)! : 1 / children.length)));
	};
	visit('', 1); return probabilities;
}

// ln(b(n)/s), where b(n)=n(log log n)^r/sqrt(log n) and
// n = a*s^power*(ln s)^logPower. Work entirely in logarithms.
export function transferRatio(logSize: number, a: number, power: number, logPower: number, r: number): number {
	const logN = Math.log(a) + power * logSize + logPower * Math.log(logSize);
	return Math.log(a) + (power - 1) * logSize + logPower * Math.log(logSize)
		+ r * Math.log(Math.log(logN)) - 0.5 * Math.log(logN);
}
