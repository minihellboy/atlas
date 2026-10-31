// Building blocks for deep-dive figures: a framed figure with a controls row
// and a caption, small control helpers, and a visibility-gated animation loop

export interface Figure {
	root: HTMLElement;
	body: HTMLElement;
	controls: HTMLElement;
	caption: HTMLElement;
}

export function figure(host: HTMLElement, label: string, title: string, caption: string): Figure {
	const root = document.createElement('figure');
	root.className = 'fig';
	root.innerHTML = `<div class="fig-head"><b>${label}</b><span>${title}</span></div><div class="fig-body"></div><div class="controls"></div><figcaption class="caption">${caption}</figcaption>`;
	host.appendChild(root);
	return {
		root,
		body: root.querySelector('.fig-body')!,
		controls: root.querySelector('.controls')!,
		caption: root.querySelector('.caption')!,
	};
}

export function button(parent: HTMLElement, label: string, onClick: (b: HTMLButtonElement) => void): HTMLButtonElement {
	const b = document.createElement('button');
	b.textContent = label;
	b.addEventListener('click', () => onClick(b));
	parent.appendChild(b);
	return b;
}

export function slider(
	parent: HTMLElement,
	label: string,
	opts: { min: number; max: number; step: number; value: number; format?: (v: number) => string },
	onInput: (v: number) => void,
): HTMLInputElement {
	const wrap = document.createElement('label');
	wrap.textContent = label;
	const input = document.createElement('input');
	input.type = 'range';
	input.min = String(opts.min);
	input.max = String(opts.max);
	input.step = String(opts.step);
	input.value = String(opts.value);
	const out = document.createElement('output');
	const format = opts.format ?? String;
	out.textContent = format(opts.value);
	input.addEventListener('input', () => {
		out.textContent = format(Number(input.value));
		onInput(Number(input.value));
	});
	wrap.append(input, out);
	parent.appendChild(wrap);
	return input;
}

export function spacer(parent: HTMLElement): void {
	const s = document.createElement('span');
	s.className = 'spacer';
	parent.appendChild(s);
}

export function readout(parent: HTMLElement): HTMLSpanElement {
	const s = document.createElement('span');
	s.className = 'readout';
	parent.appendChild(s);
	return s;
}

// Runs frame(time, dt) on requestAnimationFrame only while el is on screen
export function whenVisible(el: Element, frame: (time: number, dt: number) => void): void {
	let visible = false;
	let last = 0;
	let raf = 0;
	const loop = (now: number): void => {
		const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
		last = now;
		frame(now / 1000, dt);
		if (visible) raf = requestAnimationFrame(loop);
	};
	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		cancelAnimationFrame(raf);
		if (visible) {
			last = 0;
			raf = requestAnimationFrame(loop);
		}
	}).observe(el);
}

// A host for a wide diagram: on phones it keeps a minimum width (CSS
// --fig-min, default 720px) and scrolls sideways rather than shrinking its
// labels below legibility
export function wideHost(parent: HTMLElement, minWidth?: number): HTMLElement {
	const host = document.createElement('div');
	host.className = 'fig-scroll';
	if (minWidth) host.style.setProperty('--fig-min', `${minWidth}px`);
	parent.appendChild(host);
	return host;
}
