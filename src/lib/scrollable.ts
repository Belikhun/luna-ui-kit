// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { kitConfig } from "./config";

/** Where the debug switch is kept, under the app's storage prefix. */
function debugKey(): string {
	return `${kitConfig().storagePrefix}.scrollable.debug`;
}

export type ScrollAlign = "start" | "center" | "end";



/** Whether containers without a `debug` prop draw the debug graphs; kept in local storage so it survives a reload. */
export function isScrollableDebug(): boolean {
	try {
		return localStorage.getItem(debugKey()) === "1";
	} catch {
		return false;
	}
}

/** Turn the graphs on or off for every container mounted from now on; the ones on screen keep their own prop. */
export function setScrollableDebug(on: boolean): void {
	try {
		if (on) {
			localStorage.setItem(debugKey(), "1");
		} else {
			localStorage.removeItem(debugKey());
		}
	} catch {
		// private windows: the choice lasts until the page closes
	}
}

export interface ScrollTarget {
	top?: number;
	left?: number;
}

/** What `ScrollableContainer` hands out through `bind:controller`. */
export interface ScrollableController {
	/** The scrolling element. */
	readonly content: HTMLElement;
	readonly scrollTop: number;
	readonly scrollLeft: number;
	/** A number scrolls the wheel axis; `{ top, left }` scrolls either or both. */
	scrollTo(position: number | ScrollTarget, options?: { duration?: number }): Promise<void>;
	scrollIntoView(element: HTMLElement, options?: { block?: ScrollAlign | "nearest"; inline?: ScrollAlign | "nearest"; duration?: number }): Promise<void>;
	toTop(): void;
	toBottom(): void;
	toLeft(): void;
	toRight(): void;
	/** Re-measure after content changed outside the observers' reach. */
	update(): void;
}
