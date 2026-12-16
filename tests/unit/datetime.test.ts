// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { afterEach, describe, expect, test } from 'bun:test';
import { dateFacts, dateLocale, fmtRelative, toMillis } from '../../src/lib/components/datetime';
import { setLanguage } from '../../src/lib/i18n.svelte';

afterEach(() => {
	setLanguage('en');
});

const AT = Date.UTC(2026, 10, 14, 7, 2, 11);

describe('datetime', () => {
	test('toMillis takes numbers, strings and dates, and rejects junk', () => {
		expect(toMillis(AT)).toBe(AT);
		expect(toMillis('2026-11-14T07:02:11Z')).toBe(AT);
		expect(toMillis(new Date(AT))).toBe(AT);
		expect(toMillis('not a date')).toBeNull();
		expect(toMillis('')).toBeNull();
		expect(toMillis(null)).toBeNull();
	});

	test('the locale follows the language', () => {
		expect(dateLocale()).toBe('en-GB');
		setLanguage('vi');
		expect(dateLocale()).toBe('vi-VN');
	});

	test('relative time picks the largest unit that fits', () => {
		expect(fmtRelative(AT - 3 * 3_600_000, AT)).toBe('3 hours ago');
		expect(fmtRelative(AT + 2 * 86_400_000, AT)).toBe('in 2 days');
	});

	test('facts carry the UTC and epoch readings', () => {
		const facts = dateFacts(AT, AT + 60_000);
		expect(facts.iso).toBe('2026-11-14T07:02:11.000Z');
		expect(facts.unix).toBe(Math.floor(AT / 1000));
		expect(facts.unixMs).toBe(AT);
		expect(facts.isoLocal).toMatch(/^2026-11-14T\d\d:\d\d:11[+-]\d\d:\d\d$/);
	});
});
