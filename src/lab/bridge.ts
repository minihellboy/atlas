// What an embedded scene (src/main.ts with ?embed) exposes to its lab page:
// its controls by label, its camera, and a signal when the visitor touches it

export interface LabBridge {
	// Set a control by its label, or 'Folder/label' when a label repeats.
	// finish = false skips the onFinishChange handlers some scenes use for expensive rebuilds.
	set(name: string, value: unknown, finish?: boolean): void;
	get(name: string): unknown;
	has(name: string): boolean;
	press(name: string): void; // a button
	view(position: [number, number, number], target?: [number, number, number]): void;
	getView(): { position: number[]; target: number[] };
	onUser(f: () => void): void; // pointer, wheel or key input inside the scene
	panel(open: boolean): void;
}
