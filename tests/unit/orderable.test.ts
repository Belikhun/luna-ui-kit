// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import { createRawSnippet } from 'svelte';
import OrderableList from '../../src/lib/components/OrderableList.svelte';
import { press, render } from './helpers';

describe('OrderableList', () => {
	test('a grip moves its row with the keyboard and announces it', async () => {
		const moves: string[][] = [];
		const { target } = render(OrderableList<string>, {
			items: ['one', 'two', 'three'],
			key: (item: string) => item,
			label: (item: string) => item,
			onreorder: (items: string[]) => moves.push(items),
			item: createRawSnippet((entry: () => string) => ({ render: () => `<span>${entry()}</span>` }))
		});
		const handles = target.querySelectorAll<HTMLElement>('.handle');
		expect(handles.length).toBe(3);
		expect(handles[0]!.getAttribute('aria-label')).toContain('one');

		await press('ArrowDown', handles[0]);
		expect(moves).toEqual([['two', 'one', 'three']]);
		expect(target.querySelector('.announce')?.textContent).toContain('one');

		await press('End', target.querySelectorAll('.handle')[0]);
		expect(moves[1]).toEqual(['one', 'three', 'two']);
	});

	test('a disabled list does not move', async () => {
		const moves: string[][] = [];
		const { target } = render(OrderableList<string>, {
			items: ['a', 'b'],
			key: (item: string) => item,
			disabled: true,
			onreorder: (items: string[]) => moves.push(items),
			item: createRawSnippet((entry: () => string) => ({ render: () => `<span>${entry()}</span>` }))
		});
		await press('ArrowDown', target.querySelector('.handle'));
		expect(moves).toEqual([]);
	});
});
