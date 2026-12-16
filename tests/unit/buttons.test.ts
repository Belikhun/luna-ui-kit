// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import Btn from '../../src/lib/components/Btn.svelte';
import ButtonGroup from '../../src/lib/components/ButtonGroup.svelte';
import { click, render, settle, text } from './helpers';

function svelteFiles(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);

		return statSync(path).isDirectory()
			? svelteFiles(path)
			: name.endsWith('.svelte') ? [path] : [];
	});
}

describe('source scan', () => {
	test('every <button> in the kit has a type', () => {
		const untyped: string[] = [];

		for (const file of svelteFiles(resolve(import.meta.dir, '../../src/lib'))) {
			const source = readFileSync(file, 'utf8');

			for (const match of source.matchAll(/<button\b([^>]*)>/g)) {
				if (!/\s(type=|\{type\})/.test(match[1]!)) {
					untyped.push(`${file}: ${match[0].slice(0, 60)}`);
				}
			}
		}

		expect(untyped).toEqual([]);
	});

	test('no native title tooltips on kit markup', () => {
		const titled: string[] = [];

		for (const file of svelteFiles(resolve(import.meta.dir, '../../src/lib'))) {
			const markup = readFileSync(file, 'utf8').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');

			for (const match of markup.matchAll(/<(?:button|a|span|div)\b[^>]*\stitle=/g)) {
				titled.push(`${file}: ${match[0].slice(0, 60)}`);
			}
		}

		expect(titled).toEqual([]);
	});
});

describe('Btn', () => {
	test('variant and face classes', () => {
		const { target } = render(Btn, { variant: 'primary', children: text('Go') });
		const button = target.querySelector('button')!;
		expect(button.classList.contains('primary')).toBe(true);
		expect(button.classList.contains('face-fill')).toBe(true);
		expect(button.getAttribute('type')).toBe('button');
		expect(target.querySelector('.text')?.textContent).toBe('Go');
	});

	test('primary carries the triangle field, outline faces do not', () => {
		const primary = render(Btn, { variant: 'primary', children: text('Go') });
		expect(primary.target.querySelector('button')!.classList.contains('tri')).toBe(true);
		const normal = render(Btn, { variant: 'normal', children: text('Go') });
		expect(normal.target.querySelector('button')!.classList.contains('tri')).toBe(false);
		const off = render(Btn, { variant: 'primary', triangles: false, children: text('Go') });
		expect(off.target.querySelector('button')!.classList.contains('tri')).toBe(false);
	});

	test('pressed is announced', () => {
		const { target } = render(Btn, { pressed: true, children: text('Filter') });
		expect(target.querySelector('button')!.getAttribute('aria-pressed')).toBe('true');
	});

	test('an icon-only button is named by its title, shown through the kit tooltip', () => {
		const { target } = render(Btn, { variant: 'icon', icon: 'close', title: 'Close' });
		const button = target.querySelector('button')!;
		expect(button.getAttribute('aria-label')).toBe('Close');
		expect(button.hasAttribute('title')).toBe(false);
		expect(target.querySelector('.tip')).not.toBeNull();
	});

	test('label wins over title', () => {
		const { target } = render(Btn, { variant: 'icon', icon: 'close', title: 'Close', label: 'Close the panel' });
		expect(target.querySelector('button')!.getAttribute('aria-label')).toBe('Close the panel');
	});

	test('an async click shows the spinner until it settles', async () => {
		let finish: () => void = () => {};
		const { target } = render(Btn, { onclick: () => new Promise<void>((done) => (finish = done)), children: text('Save') });
		const button = target.querySelector('button')!;
		await click(button);
		expect(button.getAttribute('aria-busy')).toBe('true');
		expect(button.disabled).toBe(true);
		finish();
		await settle();
		expect(button.hasAttribute('aria-busy')).toBe(false);
		expect(button.disabled).toBe(false);
	});

	test('a disabled button does not run its click', async () => {
		let ran = 0;
		const { target } = render(Btn, { disabled: true, onclick: () => (ran += 1), children: text('No') });
		await click(target.querySelector('button'));
		expect(ran).toBe(0);
	});

	test('hold to confirm fires only after the hold', async () => {
		let confirmed = 0;
		let clicked = 0;
		const { target } = render(Btn, {
			variant: 'danger',
			holdToConfirm: 0.05,
			onclick: () => (clicked += 1),
			onconfirm: () => (confirmed += 1),
			children: text('Delete')
		});
		const button = target.querySelector('button')!;
		await click(button);
		expect(clicked).toBe(0);
		expect(confirmed).toBe(0);

		button.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
		await new Promise((done) => setTimeout(done, 200));
		await settle();
		expect(confirmed).toBe(1);
	});

	test('a short press does not confirm', async () => {
		let confirmed = 0;
		const { target } = render(Btn, { holdToConfirm: 0.2, onconfirm: () => (confirmed += 1), children: text('Delete') });
		const button = target.querySelector('button')!;
		button.dispatchEvent(new PointerEvent('pointerdown'));
		await new Promise((done) => setTimeout(done, 20));
		button.dispatchEvent(new PointerEvent('pointerup'));
		await new Promise((done) => setTimeout(done, 300));
		expect(confirmed).toBe(0);
	});

	test('href renders a link; external opens a new tab', () => {
		const plain = render(Btn, { href: '/docs', children: text('Docs') });
		const link = plain.target.querySelector('a')!;
		expect(link.getAttribute('href')).toBe('/docs');
		expect(link.hasAttribute('target')).toBe(false);

		const away = render(Btn, { href: 'https://example.com', external: true, children: text('Away') });
		const out = away.target.querySelector('a')!;
		expect(out.getAttribute('target')).toBe('_blank');
		expect(out.getAttribute('rel')).toBe('noreferrer');
	});
});

describe('ButtonGroup', () => {
	test('is a named group', () => {
		const { target } = render(ButtonGroup, { label: 'Actions', children: text('x') });
		const group = target.querySelector('[role="group"]');
		expect(group).not.toBeNull();
		expect(group!.getAttribute('aria-label')).toBe('Actions');
	});
});
