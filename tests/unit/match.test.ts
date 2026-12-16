// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import { matches, rowText, score } from '../../src/lib/search/match';

describe('match', () => {
	test('every term must appear, in any order and case', () => {
		expect(matches('Web server east', 'EAST web')).toBe(true);
		expect(matches('Web server east', 'west')).toBe(false);
		expect(matches('anything', '   ')).toBe(true);
	});

	test('a prefix beats a word start, which beats a buried hit', () => {
		expect(score('api-gateway', 'api')).toBeGreaterThan(score('my-api', 'api'));
		expect(score('my-api', 'api')).toBeGreaterThan(score('rapid', 'api'));
		expect(score('rapid', 'zzz')).toBe(0);
	});

	test('a term that is most of the haystack ranks higher', () => {
		expect(score('api', 'api')).toBeGreaterThan(score('api-gateway-long-name', 'api'));
	});

	test('rowText walks one level of nesting', () => {
		expect(rowText({ name: 'web', tags: ['a', 'b'], owner: { name: 'mai', deep: { hidden: 'x' } }, none: null })).toBe('web a b mai ');
		expect(rowText(null)).toBe('');
		expect(rowText(42)).toBe('42');
	});
});
