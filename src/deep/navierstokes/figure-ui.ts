export function setSelected(button: HTMLButtonElement, selected: boolean): void {
	button.classList.toggle('on', selected);
	button.setAttribute('aria-pressed', String(selected));
}

export function setPlaying(button: HTMLButtonElement, playing: boolean): void {
	button.textContent = playing ? 'Pause' : 'Play';
	button.setAttribute('aria-label', playing ? 'Pause animation' : 'Play animation');
}

export function setRange(input: HTMLInputElement, value: number, label: string): void {
	input.value = String(value);
	input.setAttribute('aria-valuetext', label);
	input.nextElementSibling!.textContent = label;
}

export const reducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
