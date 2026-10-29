import katex from 'katex';
import 'katex/dist/katex.min.css';
import './tex.css';

// Math typesetting with KaTeX, rendered synchronously to HTML strings so it
// drops into the template strings the pages are built from:
//   `… with ${tex`\det J \equiv -2`} everywhere …`   inline
//   `${texBlock`Q\,x^3 + (4 - 3bc)\,x - 2c = 0`}`     display
// The tags read their source raw, so backslashes need no escaping; ${…}
// interpolates values into the LaTeX. For text that lives in plain strings
// (timeline entries) texify() renders $…$ (inline) and $$…$$ (display).

const macros: Record<string, string> = {
	'\\R': '\\mathbb{R}',
	'\\C': '\\mathbb{C}',
	'\\N': '\\mathbb{N}',
	'\\Z': '\\mathbb{Z}',
	'\\Q': '\\mathbb{Q}',
	'\\H': '\\mathbb{H}',
	'\\F': '\\mathbb{F}',
	'\\eps': '\\varepsilon',
};

const cache = new Map<string, string>();

export function renderTex(source: string, display = false): string {
	const key = `${display ? 'D' : 'I'}${source}`;
	let html = cache.get(key);
	if (html === undefined) {
		html = katex.renderToString(source, { displayMode: display, throwOnError: false, strict: 'ignore', macros: { ...macros } });
		cache.set(key, html);
	}
	return html;
}

const raw = (strings: TemplateStringsArray, values: unknown[]): string => String.raw({ raw: strings.raw }, ...values);

export const tex = (strings: TemplateStringsArray, ...values: unknown[]): string => renderTex(raw(strings, values));

export const texBlock = (strings: TemplateStringsArray, ...values: unknown[]): string =>
	`<div class="tex-block">${renderTex(raw(strings, values), true)}</div>`;

// $$…$$ and $…$ in a string of HTML; \$ stays a literal dollar sign
export const texify = (html: string): string =>
	html
		.replace(/\$\$([\s\S]+?)\$\$/g, (_, s: string) => `<div class="tex-block">${renderTex(s, true)}</div>`)
		.replace(/(^|[^\\])\$([^$]+?)\$/g, (_, pre: string, s: string) => pre + renderTex(s))
		.replace(/\\\$/g, '$');

// A formula is an inline block, so a line may break between it and the comma
// after it or the bracket before it. Wrap each inline formula with that
// punctuation in a non-breaking span; call once on a subtree after it is built.
export function gluePunctuation(root: ParentNode = document): void {
	for (const k of root.querySelectorAll<HTMLElement>('.katex')) {
		if (k.closest('.katex-display, .tex-glue')) continue;
		const prev = k.previousSibling;
		const next = k.nextSibling;
		const before = prev?.nodeType === Node.TEXT_NODE ? /[(\[‘“]+$/.exec(prev.textContent!)?.[0] ?? '' : '';
		const after = next?.nodeType === Node.TEXT_NODE ? /^[.,;:!?)\]’”]+/.exec(next.textContent!)?.[0] ?? '' : '';
		if (!before && !after) continue;
		const glue = document.createElement('span');
		glue.className = 'tex-glue';
		k.replaceWith(glue);
		glue.append(before, k, after);
		if (before) prev!.textContent = prev!.textContent!.slice(0, -before.length);
		if (after) next!.textContent = next!.textContent!.slice(after.length);
	}
}
