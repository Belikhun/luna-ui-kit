// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import { createRawSnippet } from 'svelte';
import DataTable from '../../src/lib/components/DataTable.svelte';
import type { Column } from '../../src/lib/components/table';
import { click, press, render, settle } from './helpers';

interface Row {
	id: string;
	name: string;
	size: number;
}

const ROWS: Row[] = [
	{ id: 'a', name: 'Beta', size: 30 },
	{ id: 'b', name: 'Alpha', size: 10 },
	{ id: 'c', name: 'Gamma', size: 20 }
];

const COLUMNS: Column[] = [
	{ id: 'name', label: 'Name', sortable: true },
	{ id: 'size', label: 'Size', sortable: true },
	{ id: 'note', label: 'Note', hidden: true }
];

const cell = createRawSnippet((row: () => Row, column: () => string) => ({
	render: () => `<span>${String((row() as unknown as Record<string, unknown>)[column()] ?? '')}</span>`
}));

function names(target: HTMLElement): string[] {
	return [...target.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('td span')?.textContent ?? '').filter(Boolean);
}

function base(extra: Record<string, unknown> = {}) {
	return { columns: COLUMNS, rows: ROWS, getId: (row: Row) => row.id, cell, sortValue: (row: Row, col: string) => (row as unknown as Record<string, string | number>)[col] ?? null, ...extra };
}

describe('DataTable', () => {
	test('renders the visible columns and every row', () => {
		const { target } = render(DataTable<Row>, base());
		const headers = [...target.querySelectorAll('thead th')].map((th) => th.textContent?.trim()).filter(Boolean);
		expect(headers).toContain('Name');
		expect(headers).not.toContain('Note');
		expect(target.querySelectorAll('tbody tr').length).toBe(3);
	});

	test('a sortable header sorts by click and by keyboard, and says so', async () => {
		const { target } = render(DataTable<Row>, base());
		const header = [...target.querySelectorAll<HTMLElement>('.hcell.sortable')].find((node) => node.textContent?.includes('Name'))!;
		expect(header.getAttribute('tabindex')).toBe('0');
		await click(header);
		expect(names(target)).toEqual(['Alpha', 'Beta', 'Gamma']);
		expect(header.closest('th')?.getAttribute('aria-sort')).toBe('ascending');

		header.focus();
		await press('Enter', header);
		expect(names(target)).toEqual(['Gamma', 'Beta', 'Alpha']);
		expect(header.closest('th')?.getAttribute('aria-sort')).toBe('descending');
	});

	test('multi selection by row checkbox', async () => {
		const selected = new Set<string>();
		const { target } = render(DataTable<Row>, base({ selectable: 'multi', selected }));
		const boxes = target.querySelectorAll<HTMLElement>('tbody tr input[type="checkbox"], tbody tr [role="checkbox"]');
		expect(boxes.length).toBe(3);
		await click(boxes[1]);
		await settle();
		expect(target.querySelectorAll('tbody tr.selected, tbody tr[aria-selected="true"]').length).toBe(1);
	});

	test('an empty table shows its empty title', () => {
		const { target } = render(DataTable<Row>, base({ rows: [], emptyTitle: 'No rows yet' }));
		expect(target.textContent).toContain('No rows yet');
	});
});
