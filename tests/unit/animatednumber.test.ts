// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import { easeOutExpo, tweenValue } from '../../src/lib/components/animatednumber';

describe('animated number', () => {
	test('the easing starts at 0, ends at 1 and is past half early', () => {
		expect(easeOutExpo(0)).toBe(0);
		expect(easeOutExpo(1)).toBe(1);
		expect(easeOutExpo(-1)).toBe(0);
		expect(easeOutExpo(2)).toBe(1);
		expect(easeOutExpo(0.2)).toBeGreaterThan(0.7);
	});

	test('a count between whole numbers stays whole', () => {
		for (const progress of [0.1, 0.33, 0.5, 0.9]) {
			expect(Number.isInteger(tweenValue(10, 250, progress))).toBe(true);
		}

		expect(tweenValue(10, 250, 1)).toBe(250);
		expect(tweenValue(10, 250, 0)).toBe(10);
	});

	test('a fraction moves smoothly in either direction', () => {
		const down = tweenValue(4.5, 1.25, 0.5);

		expect(down).toBeLessThan(4.5);
		expect(down).toBeGreaterThan(1.25);
		expect(Number.isInteger(down)).toBe(false);
	});
});
