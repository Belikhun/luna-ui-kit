// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { createRawSnippet, flushSync, mount, tick, unmount, type Component, type Snippet } from 'svelte';

/** A mounted component and the element it lives in. */
export interface Rendered<P extends Record<string, unknown>> {
	target: HTMLElement;
	component: Record<string, unknown>;
}

const mounted: { component: Record<string, unknown>; target: HTMLElement }[] = [];

/**
 * Mount a component into a fresh element on the body; `cleanup` removes it.
 *
 * @param component the component to mount
 * @param props its props
 */
export function render<P extends Record<string, unknown>>(component: Component<P, any>, props: P): Rendered<P> {
	const target = document.createElement('div');
	document.body.append(target);

	const instance = mount(component, { target, props }) as Record<string, unknown>;
	flushSync();
	mounted.push({ component: instance, target });

	return { target, component: instance };
}

/** Let effects, microtasks and one macrotask run. */
export async function settle(): Promise<void> {
	flushSync();
	await tick();
	await new Promise((done) => setTimeout(done, 0));
	flushSync();
}

/**
 * Click an element and let the result render.
 *
 * @param element what to click
 */
export async function click(element: Element | null | undefined): Promise<void> {
	if (!element) {
		throw new Error('click: no element');
	}

	(element as HTMLElement).click();
	await settle();
}

/**
 * Send a key to an element (or the focused one) and let the result render.
 *
 * @param key the `KeyboardEvent.key`
 * @param element the target; the focused element when absent
 */
export async function press(key: string, element?: Element | null): Promise<void> {
	const target = element ?? document.activeElement ?? document.body;
	target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
	target.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, cancelable: true }));
	await settle();
}

/**
 * A snippet that renders one element of plain text, for `children` props.
 *
 * @param content the text
 * @param tag the element that wraps it
 */
export function text(content: string, tag = 'span'): Snippet {
	return createRawSnippet(() => ({ render: () => `<${tag}>${content}</${tag}>` }));
}

/**
 * Unmount everything `render` mounted and reset the page. The preload
 * (`tests/setup.ts`) runs it after every test of every file; registered here,
 * it would only cover the first file that imported this module.
 */
export function cleanup(): void {
	for (const { component, target } of mounted.splice(0)) {
		unmount(component);
		target.remove();
	}

	document.body.innerHTML = '';
	localStorage.clear();
}
