import { findDemo, labHref } from '../demos';
import type { LabBridge } from './bridge';
import type { Try, TryStage } from './tries';

// What a lab page (lab/<name>/, built by shell.ts) says about its demo. The
// scene itself is the stage; everything here is written for the page: the
// formula under the title, a legend for the picture, scripted Try cards,
// notes, computed figures and connections to the rest of the site.

const BASE = import.meta.env.BASE_URL;

export interface FrameStage extends TryStage {
	lab(): Promise<LabBridge>; // resolves once the embedded scene is running
}
export type FrameTry = Try<FrameStage>;

export interface LabPage {
	lede: string; // one line under the title, HTML with KaTeX
	tag: string; // what the view shows, over its top-left corner
	legend: [color: string, html: string][]; // reading the picture
	controls: string; // what the main controls do
	tries?: FrameTry[];
	notes: [title: string, html: string][];
	figuresLead?: string;
	figures?: [id: string, mount: (host: HTMLElement) => void][];
	connections: [term: string, html: string][];
}

// A link to another lab demo by name, with its title or a given label
export const lab = (name: string, label?: string): string => {
	const d = findDemo(name)!;
	return `<a href="${labHref(d)}">${label ?? d.title}</a>`;
};
export const deep = (name: string, label: string): string => `<a href="${BASE}deep/${name}/">${label}</a>`;
export const timeline = (id: string, label: string): string => `<a href="${BASE}timeline/#${id}">${label}</a>`;

// Colours used in legends, matching the scenes
export const C = { gold: '#f2c14e', green: '#5fd3a6', blue: '#6fb3f2', red: '#f07a6e', violet: '#b48cf2', white: '#e4e4ee', grey: '#8a8a9a' };
