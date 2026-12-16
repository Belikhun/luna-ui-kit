// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import CalendarGraph from '../../src/lib/components/CalendarGraph.svelte';
import { render, settle } from './helpers';

const DAY = 86_400_000;

describe('CalendarGraph', () => {
	test('about one cell per day of the range, readings on one day summed', async () => {
		const to = new Date(2026, 10, 14, 12).getTime();
		const from = to - 27 * DAY;
		const { target } = render(CalendarGraph, {
			points: [{ at: to, value: 3 }, { at: to - 3_600_000, value: 2 }],
			from,
			to,
			valueFormat: (value: number) => `sum ${value}`
		});
		await settle();
		const cells = [...target.querySelectorAll('.cell[role="img"]')];
		expect(cells.length).toBeGreaterThanOrEqual(28);
		expect(cells.length).toBeLessThanOrEqual(29);
		expect(cells.some((cell) => cell.getAttribute('aria-label')?.endsWith('sum 5'))).toBe(true);
	});

	test('no points shows the empty text', async () => {
		const { target } = render(CalendarGraph, { points: [], empty: 'No activity' });
		await settle();
		expect(target.querySelector('.empty')?.textContent).toBe('No activity');
	});
});
