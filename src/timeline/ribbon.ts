// The time axis shared by the timeline's ribbon and the overview's strip. It
// covers whole years, from the earliest date's year to the latest's: with one
// year it is January to December with every month labelled; across several,
// every third month, with the year on each January.

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface Ribbon {
	years: number; // how many calendar years the axis spans
	pos: (date: string) => number; // YYYY-MM-DD → 0..1 (outside the span: < 0 or > 1)
	ticks: { left: number; label: string }[]; // left in 0..1
}

export function ribbon(dates: string[]): Ribbon {
	const ys = dates.map((d) => Number(d.slice(0, 4)));
	const y0 = Math.min(...ys);
	const years = Math.max(...ys) - y0 + 1;
	const months = 12 * years;
	const pos = (date: string): number =>
		((Number(date.slice(0, 4)) - y0) * 12 + Number(date.slice(5, 7)) - 1 + (Number(date.slice(8, 10)) - 0.5) / 31) / months;
	const ticks = Array.from({ length: months }, (_, i) => i)
		.filter((i) => years === 1 || i % 3 === 0)
		.map((i) => ({ left: i / months, label: years > 1 && i % 12 === 0 ? `${SHORT[0]} ${y0 + i / 12}` : SHORT[i % 12] }));
	return { years, pos, ticks };
}
