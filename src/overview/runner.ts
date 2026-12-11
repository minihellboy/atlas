// Shared animation loop for live thumbnails. A thumbnail is built only when
// its card first comes near the screen (some precompute a sieve or a lattice,
// and pages hold dozens of them), then animates at ~30 fps while on screen;
// reduced motion renders a single frame

export interface Running {
	card: Element;
	// Builds the thumbnail and returns its frame function
	make: () => (time: number) => void;
	label?: string; // for error messages
}

export function runThumbs(running: Running[]): void {
	const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const byCard = new Map(running.map((r) => [r.card, r]));
	const built = new Map<Running, (time: number) => void>();
	const visible = new Set<Running>();

	const build = (r: Running): ((time: number) => void) | undefined => {
		if (!built.has(r)) {
			try {
				built.set(r, r.make());
			} catch (error) {
				console.error(`thumbnail ${r.label ?? ''} failed`, error);
				observer.unobserve(r.card);
				byCard.delete(r.card);
				return undefined;
			}
		}
		return built.get(r);
	};

	// Build a little before a card scrolls in, so it never appears blank
	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				const r = byCard.get(entry.target);
				if (!r) continue;
				if (!entry.isIntersecting) {
					visible.delete(r);
					continue;
				}
				const update = build(r);
				if (!update) continue;
				if (reduced) {
					update(3);
					observer.unobserve(r.card);
				} else visible.add(r);
			}
		},
		{ rootMargin: '300px 0px' },
	);
	for (const r of running) observer.observe(r.card);
	if (reduced) return;

	const t0 = performance.now();
	let last = 0;

	function frame(now: number): void {
		requestAnimationFrame(frame);
		if (now - last < 1000 / 30) return;
		last = now;
		const time = (now - t0) / 1000;
		for (const r of visible) {
			try {
				built.get(r)!(time);
			} catch (error) {
				console.error(error);
				visible.delete(r);
				observer.unobserve(r.card);
			}
		}
	}
	requestAnimationFrame(frame);
}
