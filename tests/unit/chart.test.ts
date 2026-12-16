// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import { CHART_SLOTS, fmtCompact, fmtValue, nearestIndex, niceTicks, seriesColors, timestamps, unitScale, unitTicks, valueAt, type Series } from '../../src/lib/components/chart';

const series = (key: string, points: [number, number | null][]): Series => ({ key, unit: 'count', points });

describe('chart helpers', () => {
	test('colours: explicit first, then the slot by position', () => {
		const colors = seriesColors([series('a', []), series('b', [])], { b: { label: 'B', color: 'red' } });
		expect(colors).toEqual({ a: CHART_SLOTS[0]!, b: 'red' });
	});

	test('unit scales', () => {
		expect(unitScale('bytes', 5 * 1024 * 1024)).toEqual({ divisor: 1024 * 1024, suffix: ' MB' });
		expect(unitScale('bytesRate', 2048).suffix).toBe(' KB/s');
		expect(unitScale('ms', 2500)).toEqual({ divisor: 1000, suffix: ' s' });
		expect(unitScale('percent', 50).suffix).toBe('%');
	});

	test('compact numbers', () => {
		expect(fmtCompact(950)).toBe('950');
		expect(fmtCompact(12_900)).toBe('12.9k');
		expect(fmtCompact(4_200_000)).toBe('4.2M');
		expect(fmtCompact(0.125)).toBe('0.13');
	});

	test('values in their unit', () => {
		expect(fmtValue(null, 'count')).toBe('–');
		expect(fmtValue(99.954, 'percent')).toBe('99.95%');
		expect(fmtValue(384, 'ms')).toBe('384 ms');
		expect(fmtValue(1200, 'ms')).toBe('1,200 ms');
	});

	test('nice ticks run from zero past the largest value', () => {
		expect(niceTicks(0, 100, 4)).toEqual([0, 25, 50, 75, 100]);
		const ticks = niceTicks(0, 7, 4);
		expect(ticks[0]).toBe(0);
		expect(ticks.at(-1)!).toBeGreaterThanOrEqual(7);
		expect(unitTicks('percent', 40).ticks).toEqual([0, 25, 50, 75, 100]);
	});

	test('timestamps, nearest index and value lookups', () => {
		const one = series('a', [[10, 1], [30, null]]);
		const two = series('b', [[20, 2], [10, 3]]);
		const all = timestamps([one, two]);
		expect(all).toEqual([10, 20, 30]);
		expect(nearestIndex(all, 24)).toBe(1);
		expect(nearestIndex(all, 26)).toBe(2);
		expect(nearestIndex([], 5)).toBe(-1);
		expect(valueAt(one, 10)).toBe(1);
		expect(valueAt(one, 30)).toBeNull();
		expect(valueAt(one, 99)).toBeNull();
	});
});
