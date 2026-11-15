// Control helpers for lab pages beyond the slider/button set of
// src/deep/figure.ts, styled by the same .controls row

export function select<T extends string>(
	parent: HTMLElement,
	label: string,
	options: readonly T[],
	value: T,
	onChange: (v: T) => void,
): HTMLSelectElement {
	const wrap = document.createElement('label');
	wrap.textContent = label;
	const input = document.createElement('select');
	for (const o of options) input.add(new Option(o, o, o === value, o === value));
	input.addEventListener('change', () => onChange(input.value as T));
	wrap.appendChild(input);
	parent.appendChild(wrap);
	return input;
}
