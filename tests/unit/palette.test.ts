// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import { brighten, BUTTON_COLORS, cssColor, PALETTE, PRIMARY_FALLBACK, resolveColor, textOn } from '../../src/lib/palette';

describe('palette', () => {
	test('cssColor reads primary from the theme, names from the palette, anything else as is', () => {
		expect(cssColor('primary')).toBe('var(--primary)');
		expect(cssColor('pink')).toBe(PALETTE.pink!);
		expect(cssColor('#123456')).toBe('#123456');
	});

	test('overrides win over the palette', () => {
		const name = Object.keys(BUTTON_COLORS)[0]!;
		expect(cssColor(name, BUTTON_COLORS)).toBe(BUTTON_COLORS[name]!);
	});

	test('textOn picks dark ink on light colours', () => {
		expect(textOn('yellow')).toBe('var(--primary-text)');
		expect(textOn('darkBlue')).toBe('#ffffff');
	});

	test('resolveColor reads --primary, falling back when unset', () => {
		document.documentElement.style.removeProperty('--primary');
		expect(resolveColor('primary')).toBe(PRIMARY_FALLBACK);
		document.documentElement.style.setProperty('--primary', '#00aaff');
		expect(resolveColor('primary')).toBe('#00aaff');
		document.documentElement.style.setProperty('--accent-test', '#abcdef');
		expect(resolveColor('var(--accent-test)')).toBe('#abcdef');
		document.documentElement.style.removeProperty('--primary');
		document.documentElement.style.removeProperty('--accent-test');
	});

	test('brighten lifts each channel towards white', () => {
		expect(brighten('#000000', 50)).toBe('rgb(128, 128, 128)');
		expect(brighten('#fff', 20)).toBe('rgb(255, 255, 255)');
		expect(brighten('rgb(100, 0, 200)', 0)).toBe('rgb(100, 0, 200)');
	});
});
