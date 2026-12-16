// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import { activeItem, type NavSection } from '../../src/lib/shell/nav';

const SECTIONS: NavSection[] = [
	{
		title: 'Main',
		items: [
			{ label: 'Home', href: '/', icon: 'home' },
			{ label: 'Items', href: '/console/items', icon: 'list' },
			{ label: 'Item logs', href: '/console/items/logs', icon: 'scroll' }
		]
	}
];

describe('activeItem', () => {
	test('the longest whole-segment prefix wins', () => {
		expect(activeItem(SECTIONS, '/console/items/42')?.label).toBe('Items');
		expect(activeItem(SECTIONS, '/console/items/logs/today')?.label).toBe('Item logs');
		expect(activeItem(SECTIONS, '/console/items')?.label).toBe('Items');
	});

	test('a longer word is not a prefix match', () => {
		expect(activeItem(SECTIONS, '/console/itemsX')).toBeNull();
	});

	test('the root item covers only the root', () => {
		expect(activeItem(SECTIONS, '/')?.label).toBe('Home');
		expect(activeItem(SECTIONS, '/elsewhere')).toBeNull();
	});
});
