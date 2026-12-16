// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { afterEach, describe, expect, test } from 'bun:test';
import { configureKit } from '../../src/lib/config';
import { applyOrder, DEFAULT_PREFS, loadPrefs, savePrefs, type Column } from '../../src/lib/components/table';

afterEach(() => {
	configureKit({ storagePrefix: 'kit' });
});

const column = (id: string): Column => ({ id, label: id }) as Column;

describe('table preferences', () => {
	test('no id or nothing saved gives the defaults', () => {
		expect(loadPrefs(undefined)).toEqual(DEFAULT_PREFS);
		expect(loadPrefs('nothing')).toEqual(DEFAULT_PREFS);
	});

	test('save and load round trip under <prefix>.table.<id>', () => {
		savePrefs('items', { ...DEFAULT_PREFS, hidden: ['size'], pageSize: 50 });
		expect(localStorage.getItem('kit.table.items')).not.toBeNull();
		expect(loadPrefs('items').hidden).toEqual(['size']);
		expect(loadPrefs('items').pageSize).toBe(50);
	});

	test('a layout an app saved before the kit is read under its own prefix', () => {
		localStorage.setItem('console.table.apps', JSON.stringify({ widths: { name: 240 }, hidden: ['owner'] }));
		configureKit({ storagePrefix: 'console' });
		const prefs = loadPrefs('apps');
		expect(prefs.widths).toEqual({ name: 240 });
		expect(prefs.hidden).toEqual(['owner']);
	});

	test('corrupt widths and entries fall back', () => {
		localStorage.setItem('kit.table.bad', JSON.stringify({ widths: { a: -4, b: 'wide', c: 120 } }));
		expect(loadPrefs('bad').widths).toEqual({ c: 120 });
		localStorage.setItem('kit.table.worse', '{not json');
		expect(loadPrefs('worse')).toEqual(DEFAULT_PREFS);
	});

	test('a saved order keeps columns it does not name next to their neighbour', () => {
		const columns = ['a', 'b', 'c', 'd'].map(column);
		expect(applyOrder(columns, ['c', 'a']).map((col) => col.id)).toEqual(['c', 'd', 'a', 'b']);
		expect(applyOrder(columns, undefined)).toBe(columns);
	});
});
