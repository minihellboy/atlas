// Shared animation loop for live thumbnails: only cards on screen animate, at
// ~30 fps; reduced motion renders a single frame

export interface Running {
	card: Element;
	update: (time: number) => void;
}

export function runThumbs(running: Running[]): void {
	const visible = new Set<Running>();
	const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	if (reduced) {
		for (const r of running) r.update(3);
		return;
	}

	const observer = new IntersectionObserver((entries) => {
		for (const entry of entries) {
			const r = running.find((x) => x.card === entry.target);
			if (!r) continue;
			if (entry.isIntersecting) visible.add(r);
			else visible.delete(r);
		}
	});
	for (const r of running) observer.observe(r.card);

	const t0 = performance.now();
	let last = 0;

	function frame(now: number): void {
		requestAnimationFrame(frame);
		if (now - last < 1000 / 30) return;
		last = now;
		const time = (now - t0) / 1000;
		for (const r of visible) {
			try {
				r.update(time);
			} catch (error) {
				console.error(error);
				visible.delete(r);
				observer.unobserve(r.card);
			}
		}
	}
	requestAnimationFrame(frame);
}
