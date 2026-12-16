// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { afterEach, describe, expect, test } from 'bun:test';
import { configureKit } from '../../src/lib/config';
import { addStrings, language, onLanguage, savedLanguage, setLanguage, t, tSplit } from '../../src/lib/i18n.svelte';

afterEach(() => {
	setLanguage('en');
	configureKit({ storagePrefix: 'kit' });
});

describe('t', () => {
	test('looks a key up in the active language', () => {
		expect(t('kit.common.cancel')).toBe('Cancel');
		setLanguage('vi');
		expect(t('kit.common.cancel')).toBe('Hủy');
	});

	test('falls back to English, then to the key', () => {
		addStrings('en', { kit: { testOnly: { english: 'Only in English' } } });
		setLanguage('vi');
		expect(t('kit.testOnly.english')).toBe('Only in English');
		expect(t('kit.testOnly.nowhere')).toBe('kit.testOnly.nowhere');
	});

	test('fills parameters and keeps a missing one visible', () => {
		addStrings('en', { kit: { testOnly: { greet: 'Hi {name}, {count} new' } } });
		expect(t('kit.testOnly.greet', { name: 'Lan', count: 3 })).toBe('Hi Lan, 3 new');
		expect(t('kit.testOnly.greet', { name: 'Lan' })).toBe('Hi Lan, {count} new');
	});

	test('addStrings rewords a kit string and later trees win', () => {
		addStrings('en', { kit: { testOnly: { word: 'one' } } });
		addStrings('en', { kit: { testOnly: { word: 'two' } } });
		expect(t('kit.testOnly.word')).toBe('two');
	});
});

describe('tSplit', () => {
	test('cuts a sentence at its slot', () => {
		addStrings('en', { kit: { testOnly: { at: 'Saved {time} by {who}' } } });
		expect(tSplit('kit.testOnly.at', 'time', { who: 'Mai' })).toEqual({ before: 'Saved ', after: ' by Mai' });
	});

	test('a translation without the slot is all before', () => {
		expect(tSplit('kit.common.cancel', 'time')).toEqual({ before: 'Cancel', after: '' });
	});
});

describe('language', () => {
	test('persist writes under the storage prefix', () => {
		configureKit({ storagePrefix: 'app' });
		setLanguage('vi', { persist: true });
		expect(localStorage.getItem('app:lang')).toBe('vi');
		expect(savedLanguage()).toBe('vi');
	});

	test('configureKit restores the saved language', () => {
		localStorage.setItem('other:lang', 'vi');
		configureKit({ storagePrefix: 'other' });
		expect(language()).toBe('vi');
	});

	test('a saved value that is no language is ignored', () => {
		localStorage.setItem('kit:lang', 'xx');
		expect(savedLanguage()).toBeNull();
	});

	test('listeners hear every switch until removed', () => {
		const heard: string[] = [];
		const stop = onLanguage((code) => heard.push(code));
		setLanguage('vi');
		setLanguage('en');
		stop();
		setLanguage('vi');
		expect(heard).toEqual(['vi', 'en']);
		expect(document.documentElement.lang).toBe('vi');
	});
});
