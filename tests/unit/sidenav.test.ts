// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import SideNav from '../../src/lib/shell/SideNav.svelte';
import type { NavSection } from '../../src/lib/shell/nav';
import { click, render } from './helpers';

const SECTIONS: NavSection[] = [
	{ title: 'Build', items: [{ label: 'Projects', href: '/projects', icon: 'folder' }, { label: 'Releases', href: '/releases', icon: 'tag' }] },
	{ title: 'Run', items: [{ label: 'Apps', href: '/apps', icon: 'cube', soon: true }] }
];

describe('SideNav', () => {
	test('expanded: titles, labels and the current page', () => {
		const { target } = render(SideNav, { sections: SECTIONS, active: SECTIONS[0]!.items[1]!, title: 'Console' });
		expect([...target.querySelectorAll('.gt')].map((node) => node.textContent)).toEqual(['Build', 'Run']);
		expect(target.querySelectorAll('.label').length).toBe(3);
		expect(target.querySelector('[aria-current="page"]')?.textContent).toContain('Releases');
		expect(target.querySelector('.soon')).not.toBeNull();
	});

	test('collapsed: one named link per item with its icon, no label text and no title', () => {
		const { target } = render(SideNav, { sections: SECTIONS, active: null, title: 'Console', collapsed: true });
		const links = [...target.querySelectorAll<HTMLAnchorElement>('a.nl')];
		expect(links.length).toBe(3);

		for (const link of links) {
			expect(link.getAttribute('aria-label')).toBeTruthy();
			expect(link.querySelector('icon')).not.toBeNull();
			expect(link.hasAttribute('title')).toBe(false);
		}

		expect(target.querySelectorAll('.label').length).toBe(0);
		expect(target.querySelector('.gt')).toBeNull();
		expect(target.querySelector('.collapse')?.getAttribute('aria-expanded')).toBe('false');
	});

	test('the toggle folds the menu, or hands the press to ontoggle', async () => {
		const own = render(SideNav, { sections: SECTIONS, active: null, title: 'Console' });
		await click(own.target.querySelector('.collapse'));
		expect(own.target.querySelector('nav.sidenav')?.classList.contains('collapsed')).toBe(true);

		let pressed = 0;
		const handed = render(SideNav, { sections: SECTIONS, active: null, title: 'Console', ontoggle: () => (pressed += 1) });
		await click(handed.target.querySelector('.collapse'));
		expect(pressed).toBe(1);
		expect(handed.target.querySelector('nav.sidenav')?.classList.contains('collapsed')).toBe(false);
	});
});
