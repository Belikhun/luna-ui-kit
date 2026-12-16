// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import { fmtBytes, fmtDuration } from '../../src/lib/format';

describe('format', () => {
	test('durations keep the two largest units', () => {
		expect(fmtDuration(null)).toBe('–');
		expect(fmtDuration(42_000)).toBe('42s');
		expect(fmtDuration(125_000)).toBe('2m 5s');
		expect(fmtDuration(3 * 3_600_000 + 60_000)).toBe('3h 1m');
		expect(fmtDuration(50 * 3_600_000)).toBe('2d 2h');
	});

	test('bytes step up by 1024 with one decimal under 100', () => {
		expect(fmtBytes(512)).toBe('512 B');
		expect(fmtBytes(1536)).toBe('1.5 KB');
		expect(fmtBytes(200 * 1024 * 1024)).toBe('200 MB');
	});
});
