// "Try" cards for lab pages: each runs a short script on the page's stage with
// a caption saying what to look at. Any real input on the stage, another Try,
// or the caption's stop button ends the running script and leaves the stage as
// it is.

export interface TryStage {
	root: HTMLElement;
	caption(html: string | null, onStop?: () => void): void;
	onUser(cb: () => void): void;
}

export interface TryCtx {
	say(html: string): void;
	wait(seconds: number): Promise<void>;
	tween(seconds: number, f: (t: number) => void, ease?: (t: number) => number): Promise<void>;
}

export interface Try<S extends TryStage> {
	title: string;
	text: string;
	run(stage: S, ctx: TryCtx): Promise<void>;
}

const CANCEL = Symbol('cancel');
export const smooth = (t: number): number => t * t * (3 - 2 * t);
export const linear = (t: number): number => t;

// A caption box for a stage: appended to the view, shown while a Try runs
export function captionBox(view: HTMLElement): TryStage['caption'] {
	const el = document.createElement('div');
	el.className = 'try-caption';
	el.hidden = true;
	el.innerHTML = '<div class="text"></div><button type="button">stop</button>';
	view.appendChild(el);
	let onStop: (() => void) | undefined;
	el.querySelector('button')!.addEventListener('click', () => onStop?.());
	return (html, stop) => {
		el.hidden = html === null;
		if (html !== null) el.querySelector('.text')!.innerHTML = html;
		onStop = stop;
	};
}

export function mountTries<S extends TryStage>(stage: S, host: HTMLElement, tries: Try<S>[]): void {
	let token = 0;
	let active: HTMLButtonElement | null = null;
	const setActive = (b: HTMLButtonElement | null): void => {
		if (active) {
			active.classList.remove('on');
			active.textContent = '▶ Try';
		}
		active = b;
		if (b) {
			b.classList.add('on');
			b.textContent = '■ Stop';
		}
	};
	// Also after a script has finished, while its last caption is still up
	const stop = (): void => {
		token++;
		stage.caption(null);
		setActive(null);
	};
	stage.onUser(stop);

	async function start(t: Try<S>, b: HTMLButtonElement): Promise<void> {
		const my = ++token;
		setActive(b);
		const top = stage.root.getBoundingClientRect().top;
		if (top < -40 || top > innerHeight * 0.5) scrollTo({ top: 0, behavior: 'smooth' });
		const check = (): void => {
			if (my !== token) throw CANCEL;
		};
		// The stage as the script sees it: anything it awaits on the stage (the
		// embedded scene's bridge, say) checks on resolving that this Try is still
		// the running one, so a script stopped while waiting does not go on
		const guarded = new Proxy(stage, {
			get(target, key, receiver) {
				const v = Reflect.get(target, key, receiver);
				if (typeof v !== 'function') return v;
				return (...args: unknown[]) => {
					const r = v.apply(target, args);
					return r instanceof Promise ? r.then((x) => (check(), x)) : r;
				};
			},
		});
		const ctx: TryCtx = {
			say(html) {
				check();
				stage.caption(`<b>${t.title}</b> · ${html}`, stop);
			},
			wait: (seconds) =>
				new Promise((resolve, reject) => {
					setTimeout(() => (my === token ? resolve() : reject(CANCEL)), seconds * 1000);
				}),
			tween: (seconds, f, ease = smooth) =>
				new Promise((resolve, reject) => {
					const t0 = performance.now();
					const step = (now: number): void => {
						if (my !== token) return reject(CANCEL);
						const u = Math.min(1, (now - t0) / (seconds * 1000));
						f(ease(u));
						if (u < 1) requestAnimationFrame(step);
						else resolve();
					};
					requestAnimationFrame(step);
				}),
		};
		try {
			await t.run(guarded, ctx);
			if (my !== token) return;
			setActive(null);
			await ctx.wait(6); // leave the last caption up for a moment
			stage.caption(null);
		} catch (error) {
			if (error !== CANCEL) {
				console.error(error);
				if (my === token) stop();
			}
		}
	}

	for (const t of tries) {
		const card = document.createElement('article');
		card.className = 'try-card';
		card.innerHTML = `<h3>${t.title}</h3><p>${t.text}</p>`;
		const b = document.createElement('button');
		b.type = 'button';
		b.className = 'try-button';
		b.textContent = '▶ Try';
		b.addEventListener('click', () => {
			if (active === b) stop();
			else void start(t, b);
		});
		card.appendChild(b);
		host.appendChild(card);
	}
}
