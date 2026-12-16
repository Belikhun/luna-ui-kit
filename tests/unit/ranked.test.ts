// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import RankedList from '../../src/lib/components/RankedList.svelte';
import { middleCut, MONO_TAIL } from '../../src/lib/components/ranked';
import { click, render } from './helpers';

describe('ranked', () => {
	test('a short label stays whole; a long one keeps its tail', () => {
		expect(middleCut('/api/items')).toEqual({ head: '/api/items', tail: '' });
		const long = '/api/v2/projects/web/releases/latest/artifacts.tar.gz';
		const cut = middleCut(long);
		expect(cut.tail.length).toBe(MONO_TAIL);
		expect(cut.head + cut.tail).toBe(long);
	});

	test('the list sorts by count, caps at its limit and expands', async () => {
		const rows = [1, 5, 3, 9, 7].map((count) => ({ key: `k${count}`, count }));
		const { target } = render(RankedList, { rows, label: 'Top', limit: 3 });
		const labels = () => [...target.querySelectorAll('li .text')].map((node) => node.textContent);
		expect(labels()).toEqual(['k9', 'k7', 'k5']);
		await click(target.querySelector('.more'));
		expect(labels().length).toBe(5);
	});

	test('an empty list says so', () => {
		const { target } = render(RankedList, { rows: [], label: 'Top', empty: 'Nothing yet' });
		expect(target.querySelector('.empty')?.textContent).toBe('Nothing yet');
	});
});
