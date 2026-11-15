// Controls and the side panel for the forms stage. The surface and the solid
// build their controls from these pieces and describe what they show as
// PanelData, so both views look and read the same.

export type Part = 'form' | 'exact' | 'coexact' | 'harmonic';
export const PART_COLOR: Record<Part, string> = { form: '#e4e4ee', exact: '#6fb3f2', coexact: '#5fd3a6', harmonic: '#f2c14e' };
export const PART_NAME: Record<Part, [symbol: string, name: string]> = {
	form: ['ω', 'whole'],
	exact: ['dα', 'gradient'],
	coexact: ['δβ', 'swirl'],
	harmonic: ['h', 'harmonic'],
};

// --- Controls --------------------------------------------------------------------------

export interface Choice<T extends string> {
	el: HTMLElement;
	set(v: T): void;
	setOptions(opts: [T, string][], v: T): void;
}

// A row of buttons, one of which is on
export function tabs<T extends string>(parent: HTMLElement, label: string, options: [T, string][], value: T, onChange: (v: T) => void): Choice<T> {
	const el = document.createElement('div');
	el.className = 'fs-tabs';
	el.setAttribute('role', 'tablist');
	el.setAttribute('aria-label', label);
	let current = value;
	const fill = (opts: [T, string][]): void => {
		el.replaceChildren(
			...opts.map(([v, text]) => {
				const b = document.createElement('button');
				b.type = 'button';
				b.setAttribute('role', 'tab');
				b.dataset.value = v;
				b.innerHTML = text;
				b.addEventListener('click', () => {
					if (v !== current) onChange(v);
				});
				return b;
			}),
		);
		paint();
	};
	const paint = (): void => el.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.value === current)));
	fill(options);
	parent.appendChild(el);
	return {
		el,
		set(v) {
			current = v;
			paint();
		},
		setOptions(opts, v) {
			current = v;
			fill(opts);
		},
	};
}

export function pick<T extends string>(parent: HTMLElement, label: string, options: [T, string][], value: T, onChange: (v: T) => void): Choice<T> {
	const el = document.createElement('label');
	el.className = 'fs-pick';
	el.innerHTML = `<span>${label}</span>`;
	const input = document.createElement('select');
	const fill = (opts: [T, string][], v: T): void => input.replaceChildren(...opts.map(([val, text]) => new Option(text, val, val === v, val === v)));
	fill(options, value);
	input.addEventListener('change', () => onChange(input.value as T));
	el.appendChild(input);
	parent.appendChild(el);
	return { el, set: (v) => void (input.value = v), setOptions: fill };
}

export interface Toggle {
	el: HTMLButtonElement;
	set(on: boolean): void;
}
export function toggle(parent: HTMLElement, label: string, title: string, onClick: () => void): Toggle {
	const el = document.createElement('button');
	el.type = 'button';
	el.className = 'fs-toggle';
	el.innerHTML = label;
	el.title = title;
	el.setAttribute('aria-pressed', 'false');
	el.addEventListener('click', onClick);
	parent.appendChild(el);
	return { el, set: (on) => el.setAttribute('aria-pressed', String(on)) };
}
export function action(parent: HTMLElement, label: string, title: string, onClick: () => void): HTMLButtonElement {
	const el = document.createElement('button');
	el.type = 'button';
	el.className = 'fs-action';
	el.innerHTML = label;
	el.title = title;
	el.addEventListener('click', onClick);
	parent.appendChild(el);
	return el;
}

export interface Range {
	el: HTMLElement;
	set(v: number, max?: number): void;
}
// A labelled slider; onInput while dragging, onChange on release (for expensive rebuilds)
export function range(parent: HTMLElement, label: string, opts: { min: number; max: number; step: number; value: number; format?: (v: number) => string }, onInput: ((v: number) => void) | null, onChange?: (v: number) => void): Range {
	const el = document.createElement('label');
	el.className = 'fs-range';
	const format = opts.format ?? String;
	el.innerHTML = `<span>${label}</span><input type="range" min="${opts.min}" max="${opts.max}" step="${opts.step}" value="${opts.value}"><output>${format(opts.value)}</output>`;
	const input = el.querySelector('input')!, out = el.querySelector('output')!;
	input.addEventListener('input', () => {
		out.textContent = format(Number(input.value));
		onInput?.(Number(input.value));
	});
	if (onChange) input.addEventListener('change', () => onChange(Number(input.value)));
	parent.appendChild(el);
	return {
		el,
		set(v, max) {
			if (max !== undefined) input.max = String(max);
			input.value = String(v);
			out.textContent = format(v);
		},
	};
}

export function group(parent: HTMLElement, label?: string): HTMLElement {
	const el = document.createElement('div');
	el.className = 'fs-group';
	if (label) el.innerHTML = `<span class="fs-group-label">${label}</span>`;
	parent.appendChild(el);
	return el;
}

// --- Numbers ---------------------------------------------------------------------------

// A value next to a reference scale: below 1e-10 of it, print 0
export const num = (x: number, ref = 1, digits = 6): string => {
	if (Number.isNaN(x)) return '—';
	if (Math.abs(x) <= 1e-10 * Math.max(Math.abs(ref), 1e-300)) return '0';
	const s = Math.abs(x) >= 1e5 || Math.abs(x) < 1e-3 ? x.toExponential(2) : x.toFixed(digits);
	return s.replace('-', '−');
};
export const pct = (v: number, total: number): string => {
	const f = v / Math.max(total, 1e-300);
	return f < 5e-4 ? '0%' : f > 0.9995 && f < 1.0005 ? '100%' : `${(100 * f).toFixed(f < 0.1 ? 1 : 0)}%`;
};

// --- The side panel --------------------------------------------------------------------

export type Tone = 'ok' | 'bad' | 'muted' | 'gold' | Part;
export interface Fact {
	k: string; // label, HTML
	v: string; // value, HTML
	tone?: Tone;
}
export interface Legend {
	ramp: 'diverging' | 'sequential' | 'none';
	lo?: string; // ends of the ramp
	hi?: string;
	text: string; // what the colour and the marks mean
}
export interface PanelData {
	title: string; // the form, HTML
	note?: string; // one plain sentence about it
	split?: { exact: number; coexact: number; harmonic: number; total: number; part: Part; parts?: Part[] }; // squared norms
	facts: Fact[];
	foot?: string; // one sentence about the current view
	complex: { dims: number[]; ranks: number[]; names: string[]; chi: number; star?: string };
	legend: Legend;
}

const SUP = '⁰¹²³', SUB = '₀₁₂₃';

export class Panel {
	private readonly form: HTMLElement;
	private readonly facts: HTMLElement;
	private readonly probeEl: HTMLElement;
	private readonly complexEl: HTMLElement;
	private readonly legendEl: HTMLElement;

	constructor(host: HTMLElement, private readonly onPart: (p: Part) => void) {
		host.innerHTML = `
			<section class="fp-form" aria-live="polite"></section>
			<section class="fp-facts"></section>
			<section class="fp-probe" hidden></section>
			<section class="fp-legend"></section>
			<details class="fp-complex" open>
				<summary>The mesh as a chain complex</summary>
				<div class="fp-complex-body"></div>
			</details>`;
		this.form = host.querySelector('.fp-form')!;
		this.facts = host.querySelector('.fp-facts')!;
		this.probeEl = host.querySelector('.fp-probe')!;
		this.complexEl = host.querySelector('.fp-complex-body')!;
		this.legendEl = host.querySelector('.fp-legend')!;
		this.form.addEventListener('click', (e) => {
			const b = (e.target as HTMLElement).closest<HTMLElement>('[data-part]');
			if (b && !b.hasAttribute('disabled')) this.onPart(b.dataset.part as Part);
		});
	}

	render(d: PanelData): void {
		let split = '';
		if (d.split) {
			const s = d.split;
			const parts: Part[] = s.parts ?? ['form', 'exact', 'coexact', 'harmonic'];
			const val = (p: Part): number => (p === 'form' ? s.total : s[p]);
			const tot = Math.max(s.exact + s.coexact + s.harmonic, 1e-300);
			const seg = (['exact', 'harmonic', 'coexact'] as const)
				.map((p) => {
					const w = (100 * s[p]) / tot;
					return w < 0.05 ? '' : `<span data-part="${p}" style="width:${w}%;background:${PART_COLOR[p]}" title="${PART_NAME[p][0]}: ${pct(s[p], s.total)}"></span>`;
				})
				.join('');
			const chips = parts
				.map((p) => {
					const zero = p !== 'form' && val(p) <= 1e-12 * Math.max(s.total, 1e-300);
					return `<button type="button" data-part="${p}" class="fp-chip${p === s.part ? ' on' : ''}" style="--c:${PART_COLOR[p]}" aria-pressed="${p === s.part}">
						<b>${PART_NAME[p][0]}</b><span>${PART_NAME[p][1]}</span><em>${p === 'form' ? 'all' : zero ? '0' : pct(val(p), s.total)}</em></button>`;
				})
				.join('');
			split = `<div class="fp-bar" role="img" aria-label="energy split">${seg}</div><div class="fp-chips">${chips}</div>`;
		}
		this.form.innerHTML = `<h3>${d.title}</h3>${d.note ? `<p>${d.note}</p>` : ''}${split}`;
		this.facts.innerHTML =
			(d.facts.length ? `<dl>${d.facts.map((f) => `<dt>${f.k}</dt><dd class="t-${f.tone ?? 'plain'}">${f.v}</dd>`).join('')}</dl>` : '') +
			(d.foot ? `<p class="fp-foot">${d.foot}</p>` : '');
		this.facts.hidden = !d.facts.length && !d.foot;
		const L = d.legend;
		this.legendEl.innerHTML =
			(L.ramp !== 'none' ? `<div class="fp-ramp ${L.ramp}"><span>${L.lo ?? ''}</span><i></i><span>${L.hi ?? ''}</span></div>` : '') + `<p>${L.text}</p>`;
		this.renderComplex(d.complex);
	}

	probe(html: string | null): void {
		this.probeEl.hidden = html === null;
		if (html !== null) this.probeEl.innerHTML = html;
	}

	private renderComplex(c: PanelData['complex']): void {
		const k = c.dims.length;
		const betti = c.dims.map((d, i) => d - (i > 0 ? c.ranks[i - 1] : 0) - (i < k - 1 ? c.ranks[i] : 0));
		const max = Math.max(...c.dims);
		const rows = c.dims.map((d, i) => {
			const ex = i > 0 ? c.ranks[i - 1] : 0, co = i < k - 1 ? c.ranks[i] : 0;
			const width = (100 * d) / max;
			const seg = (n: number, p: Part, min = 0): string => (n ? `<span style="flex:${Math.max(n, min)} 0 0;background:${PART_COLOR[p]}"></span>` : '');
			const bar = `<div class="fp-dims" style="width:${width}%">${seg(ex, 'exact')}${seg(betti[i], 'harmonic', d / 60)}${seg(co, 'coexact')}</div>`;
			const arrow = i < k - 1 ? `<div class="fp-d">d${SUB[i]} ↓ <span>rank ${c.ranks[i]}</span></div>` : '';
			return `<div class="fp-space"><b>Ω${SUP[i]}</b><span>${d} ${c.names[i]}</span></div>${bar}${arrow}`;
		});
		this.complexEl.innerHTML = `
			${rows.join('')}
			<div class="fp-betti">${betti.map((b, i) => `<span class="${b ? 'on' : ''}">b${SUB[i]} = ${b}</span>`).join('')}<span>χ = ${c.chi}</span></div>
			<p class="fp-small">Each bar is a space of forms. <span style="color:${PART_COLOR.exact}">Blue</span>: exact, the image of the d above. <span style="color:${PART_COLOR.coexact}">Green</span>: what the d below maps one-to-one onto the next blue. <span style="color:${PART_COLOR.harmonic}">Gold</span>: the rest, harmonic, b<sub>k</sub> dimensions.${c.star ? ` ${c.star}` : ''}</p>`;
	}
}
