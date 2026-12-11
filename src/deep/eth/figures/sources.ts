import { select, studyFigure } from '../../study';
import { SOURCES, REVIEWED, type SourceGroup } from '../sources';

export function sourcesFigure(host: HTMLElement): void {
	const fig = studyFigure(host, 'Source library', 'Follow the statement to its source',
		`All 31 references in the supplied Wikipedia article, its further reading, and primary additions. “Section inspected” means relevant statements or sections were read; it does not mean the complete proof was independently verified. News entries are bibliographic pointers. Research checked ${REVIEWED}; this is a dated collection, not an exhaustive survey of all literature.`);
	const label = document.createElement('label'); label.textContent = 'Search sources';
	const search = document.createElement('input'); search.type = 'search'; search.placeholder = 'Author, theorem, Lean, treewidth…'; label.append(search); fig.controls.append(label);
	const groups: Array<'All sources' | SourceGroup> = ['All sources', 'Foundations', 'Paper & Lean', 'Review & exposition', 'New research', 'News'];
	let group: typeof groups[number] = 'All sources';
	select(fig.controls, 'Collection', groups, (i) => { group = groups[i]; draw(); });
	const status = document.createElement('p'); status.className = 'eth-source-count'; status.setAttribute('aria-live', 'polite');
	const list = document.createElement('ol'); list.className = 'eth-source-list'; fig.body.append(status, list);
	function draw(): void {
		const term = search.value.toLocaleLowerCase();
		const filtered = SOURCES.filter((s) => (group === 'All sources' || s.group === group) && `${s.title} ${s.author} ${s.note} ${s.wiki ? `wiki ${s.wiki}` : ''}`.toLocaleLowerCase().includes(term));
		status.textContent = `${filtered.length} / ${SOURCES.length} sources · 31 article references mapped`;
		list.replaceChildren();
		for (const s of filtered) {
			const li = document.createElement('li'); li.id = `source-${s.id}`;
			const meta = document.createElement('span'); meta.className = 'eth-source-meta'; meta.textContent = `${s.wiki ? `W${String(s.wiki).padStart(2, '0')}` : '+'} · ${s.group} · ${s.year}`;
			const title = document.createElement('a'); title.href = s.url; title.target = '_blank'; title.rel = 'noopener'; title.textContent = s.title;
			const author = document.createElement('span'); author.className = 'eth-source-author'; author.textContent = s.author;
			const note = document.createElement('p'); note.textContent = s.note;
			const state = document.createElement('span'); state.className = 'eth-source-state'; state.textContent = s.checked ? 'Relevant section inspected' : 'Bibliographic pointer';
			li.append(meta, title, author, note, state); list.append(li);
		}
		if (!filtered.length) { const p = document.createElement('p'); p.textContent = 'No matching sources. Clear the search or choose another collection.'; list.append(p); }
	}
	search.addEventListener('input', draw); draw();
}
