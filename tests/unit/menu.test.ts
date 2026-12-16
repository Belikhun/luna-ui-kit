// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import ContextMenu from '../../src/lib/components/ContextMenu.svelte';
import { menuGroups, splitMenuGroups, tidyMenu, type ContextMenuItem } from '../../src/lib/components/contextmenu';
import { toMenuItems } from '../../src/lib/components/menu';
import { press, render, settle } from './helpers';

const row = (label: string, extra: Partial<ContextMenuItem> = {}): ContextMenuItem => ({ label, ...extra });

describe('menu grouping', () => {
	test('menuGroups joins non-empty groups with one divider', () => {
		const menu = menuGroups([row('a')], [], [row('b'), row('c')]);
		expect(menu.map((item) => item.separator ? '|' : item.label)).toEqual(['a', '|', 'b', 'c']);
	});

	test('splitMenuGroups undoes it', () => {
		const groups = splitMenuGroups(menuGroups([row('a')], [row('b')]));
		expect(groups.map((group) => group.map((item) => item.label))).toEqual([['a'], ['b']]);
	});

	test('tidyMenu drops dangling dividers, empty headers and empty submenus', () => {
		const menu = tidyMenu([
			{ separator: true },
			{ header: true, label: 'Empty' },
			{ separator: true },
			row('a'),
			{ separator: true },
			{ separator: true },
			row('sub', { submenu: [] }),
			row('b'),
			{ separator: true }
		]);
		expect(menu.map((item) => item.separator ? '|' : item.label)).toEqual(['a', '|', 'b']);
	});

	test('toMenuItems maps the flat dropdown model', () => {
		const items = toMenuItems([{ label: 'Start', icon: 'play', action: () => {} }]);
		expect(items[0]?.label).toBe('Start');
	});
});

describe('ContextMenu keyboard', () => {
	test('arrows move between items, wrapping; Escape closes', async () => {
		const ran: string[] = [];
		const { component } = render(ContextMenu, {
			items: [
				row('One', { action: () => void ran.push('one') }),
				row('Two', { action: () => void ran.push('two') }),
				row('Three', { action: () => void ran.push('three') })
			]
		});
		const menu = component as unknown as { openAt(x: number, y: number): Promise<void>; isOpen(): boolean };
		await menu.openAt(10, 10);
		await new Promise((done) => setTimeout(done, 50));
		await settle();

		const items = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];
		expect(items.length).toBe(3);
		expect(document.activeElement).toBe(items[0]!);

		await press('ArrowDown');
		expect(document.activeElement).toBe(items[1]!);
		await press('ArrowUp');
		await press('ArrowUp');
		expect(document.activeElement).toBe(items[2]!);
		await press('Home');
		expect(document.activeElement).toBe(items[0]!);

		await press('Escape');
		expect(menu.isOpen()).toBe(false);
	});
});
