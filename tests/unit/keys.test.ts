// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { afterEach, describe, expect, test } from 'bun:test';
import { isApplePlatform, shortcutLabel } from '../../src/lib/keys';

const original = Object.getOwnPropertyDescriptor(navigator, 'platform');

function platform(value: string): void {
	Object.defineProperty(navigator, 'platform', { value, configurable: true });
}

afterEach(() => {
	if (original) {
		Object.defineProperty(navigator, 'platform', original);
	} else {
		delete (navigator as unknown as Record<string, unknown>).platform;
	}
});

describe('keys', () => {
	test('elsewhere the shortcut reads as written', () => {
		platform('Linux x86_64');
		expect(isApplePlatform()).toBe(false);
		expect(shortcutLabel('Ctrl+Shift+F')).toBe('Ctrl+Shift+F');
	});

	test('on a Mac Ctrl and Alt take their symbols', () => {
		platform('MacIntel');
		expect(isApplePlatform()).toBe(true);
		expect(shortcutLabel('Ctrl+Alt+K')).toBe('⌘+⌥+K');
	});
});
