// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { afterEach, describe, expect, test } from 'bun:test';
import { configureKit, kitConfig } from '../../src/lib/config';

afterEach(() => {
	configureKit({ storagePrefix: 'kit', appTitle: '', brandIcon: null });
});

describe('configureKit', () => {
	test('the defaults hold before any call', () => {
		expect(kitConfig().storagePrefix).toBe('kit');
	});

	test('sets the prefix and keeps fields left out', () => {
		configureKit({ storagePrefix: 'one', appTitle: 'Console' });
		configureKit({ storagePrefix: 'two' });
		expect(kitConfig()).toEqual({ storagePrefix: 'two', appTitle: 'Console', brandIcon: null });
	});
});
