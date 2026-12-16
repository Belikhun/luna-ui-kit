// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

/**
 * Real input for steps that need it. The Playwright runner installs
 * `window.__kitDriver` before the page loads; in a plain browser it is absent,
 * keys are dispatched as synthetic events and `trusted` steps are skipped.
 */

/** What the headless runner provides. */
export interface KitDriver {
	press(key: string): Promise<void>;
	hover(selector: string): Promise<void>;
	click(selector: string): Promise<void>;
}

declare global {
	interface Window {
		__kitDriver?: KitDriver;
	}
}

/** The installed driver, or null. */
export function driver(): KitDriver | null {
	if (typeof window === 'undefined') {
		return null;
	}

	return window.__kitDriver ?? null;
}

const MARK = 'data-kit-target';
let marks = 0;

/** A selector that names exactly this element, so the driver can reach it. */
export function selectorFor(element: Element): string {
	let mark = element.getAttribute(MARK);

	if (!mark) {
		marks += 1;
		mark = String(marks);
		element.setAttribute(MARK, mark);
	}

	return `[${MARK}="${mark}"]`;
}

/** A synthetic key press on the focused element. */
export function syntheticPress(key: string): void {
	const target = document.activeElement ?? document.body;
	const init: KeyboardEventInit = { key, bubbles: true, cancelable: true, composed: true };

	target.dispatchEvent(new KeyboardEvent('keydown', init));
	target.dispatchEvent(new KeyboardEvent('keyup', init));
}

/** A synthetic pointer press and click. */
export function syntheticClick(element: Element): void {
	const init = { bubbles: true, cancelable: true, composed: true, button: 0 };

	element.dispatchEvent(new PointerEvent('pointerdown', init));
	element.dispatchEvent(new MouseEvent('mousedown', init));
	element.dispatchEvent(new PointerEvent('pointerup', init));
	element.dispatchEvent(new MouseEvent('mouseup', init));

	if (element instanceof HTMLElement) {
		element.click();
	} else {
		element.dispatchEvent(new MouseEvent('click', init));
	}
}

/** A synthetic hover. */
export function syntheticHover(element: Element): void {
	const init = { bubbles: false, cancelable: true, composed: true };

	element.dispatchEvent(new PointerEvent('pointerenter', init));
	element.dispatchEvent(new MouseEvent('mouseenter', init));
	element.dispatchEvent(new MouseEvent('mouseover', { ...init, bubbles: true }));
}
