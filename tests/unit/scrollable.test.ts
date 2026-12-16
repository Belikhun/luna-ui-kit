// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ScrollableContainer from '../../src/lib/components/ScrollableContainer.svelte';
import { isScrollableDebug, setScrollableDebug, type ScrollableController } from '../../src/lib/scrollable';
import { render, settle, text } from './helpers';

/** The one file allowed a native scroller: the component every other one uses */
const OWNER = 'ScrollableContainer.svelte';

/** `overflow`, `overflow-x` or `overflow-y` set to `auto` or `scroll`, in either value of the pair */
const NATIVE_SCROLL = /overflow(?:-[xy])?\s*:[^;{}]*\b(?:auto|scroll)\b/g;

function styledFiles(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);

		if (statSync(path).isDirectory()) {
			return styledFiles(path);
		}

		return /\.(svelte|scss|css)$/.test(name) ? [path] : [];
	});
}

describe('source scan', () => {
	test('nothing scrolls natively outside ScrollableContainer (GUIDELINES, G1a)', () => {
		const native: string[] = [];
		const roots = ['../../src/lib', '../../src/showcase', '../../src/routes'];

		for (const root of roots) {
			for (const file of styledFiles(resolve(import.meta.dir, root))) {
				if (file.endsWith(OWNER)) {
					continue;
				}

				const source = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

				for (const match of source.matchAll(NATIVE_SCROLL)) {
					native.push(`${file}: ${match[0]}`);
				}
			}
		}

		expect(native).toEqual([]);
	});

	test('the scan pattern catches every spelling', () => {
		for (const rule of ['overflow: auto;', 'overflow-y: auto;', 'overflow-x: scroll;', 'overflow: hidden auto;', 'overflow:scroll']) {
			expect(rule.match(NATIVE_SCROLL)).not.toBeNull();
		}

		for (const rule of ['overflow: hidden;', 'overflow-x: clip;', 'overflow: visible;']) {
			expect(rule.match(NATIVE_SCROLL)).toBeNull();
		}
	});
});

describe('ScrollableContainer', () => {
	test('renders its content inside the scroller and carries the caller class on the root', async () => {
		const { target } = render(ScrollableContainer, { class: 'page', children: text('Rows') });
		await settle();
		const root = target.querySelector('.scrollable')!;
		expect(root.classList.contains('page')).toBe(true);
		expect(root.querySelector(':scope > .content')?.textContent).toBe('Rows');
	});

	test('draws its own thumbs unless told to use the native bar', async () => {
		const custom = render(ScrollableContainer, { children: text('a') });
		await settle();
		expect(custom.target.querySelector('.scrollable')!.classList.contains('custom')).toBe(true);
		const native = render(ScrollableContainer, { scrollbar: false, children: text('a') });
		await settle();
		expect(native.target.querySelector('.scrollable')!.classList.contains('custom')).toBe(false);
	});

	test('hands its controller to the caller', async () => {
		const props: { controller: ScrollableController | null | undefined } = { controller: null };
		render(ScrollableContainer, {
			children: text('a'),
			get controller() {
				return props.controller;
			},
			set controller(value: ScrollableController | null | undefined) {
				props.controller = value;
			}
		});
		await settle();
		const controller = props.controller;
		expect(controller?.content.classList.contains('content')).toBe(true);
		expect(controller?.scrollTop).toBe(0);
	});

	test('the debug switch is remembered', () => {
		setScrollableDebug(true);
		expect(isScrollableDebug()).toBe(true);
		setScrollableDebug(false);
		expect(isScrollableDebug()).toBe(false);
	});
});

