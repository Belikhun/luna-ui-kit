// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { kitConfig } from './config';
import en from './lang/en.json';
import vi from './lang/vi.json';

/**
 * The kit's language strings. Dictionaries are trees addressed by dot path
 * (`t('kit.common.cancel')`) with `{name}` placeholders. A key missing in the
 * active language falls back to English, then to the key itself, so a gap
 * shows on screen instead of throwing.
 *
 * `t()` reads a reactive stamp, so templates repaint on a language switch. An
 * app changes a kit string with `addStrings()`, and keeps its own strings in
 * step through `onLanguage()`.
 */

/** A locale the kit ships. */
export type LanguageCode = 'en' | 'vi';

/** A locale and how pickers label it. */
export interface LanguageInfo {
	code: LanguageCode;
	/** The language's own name for itself */
	label: string;
}

/** A tree of strings, addressed by dot path. */
export type LangTree = { [key: string]: string | LangTree };

/** Options of `setLanguage`. */
export interface SetLanguageOptions {
	/** Remember the choice in this browser, under `<storagePrefix>:lang` */
	persist?: boolean;
}

/** The locales the kit ships, in picker order. */
export const LANGUAGES: LanguageInfo[] = [
	{ code: 'en', label: 'English' },
	{ code: 'vi', label: 'Tiếng Việt' }
];

const dictionaries: Record<LanguageCode, LangTree> = {
	en: en as LangTree,
	vi: vi as LangTree
};

const locale = $state({
	code: 'en' as LanguageCode,
	// bumped on every switch and every added tree, so t() repaints
	stamp: 0
});

const listeners = new Set<(code: LanguageCode) => void>();

const inBrowser = typeof window !== 'undefined';

function storageKey(): string {
	return `${kitConfig().storagePrefix}:lang`;
}

/** True when `code` names a locale the kit ships. */
export function isLanguage(code: string): code is LanguageCode {
	return LANGUAGES.some((lang) => lang.code === code);
}

/** The active locale. Tracked: reading it in a template subscribes to switches. */
export function language(): LanguageCode {
	void locale.stamp;

	return locale.code;
}

/**
 * Switch the active locale and repaint every string.
 *
 * @param code the locale to switch to
 * @param options `persist` remembers the choice in this browser
 */
export function setLanguage(code: LanguageCode, options: SetLanguageOptions = {}): void {
	if (options.persist && inBrowser) {
		try {
			localStorage.setItem(storageKey(), code);
		} catch {
			// storage blocked: the switch still applies to this page
		}
	}

	if (locale.code === code) {
		return;
	}

	locale.code = code;
	locale.stamp += 1;

	if (typeof document !== 'undefined') {
		document.documentElement.lang = code;
	}

	for (const listener of listeners) {
		listener(code);
	}
}

/** The locale this browser saved with `persist`, or null when it saved none. */
export function savedLanguage(): LanguageCode | null {
	if (!inBrowser) {
		return null;
	}

	try {
		const saved = localStorage.getItem(storageKey());

		return saved !== null && isLanguage(saved)
			? saved
			: null;
	} catch {
		return null;
	}
}

/** Switch to the saved locale, if this browser saved one. `configureKit` calls it. */
export function restoreLanguage(): void {
	const saved = savedLanguage();

	if (saved !== null) {
		setLanguage(saved);
	}
}

/**
 * Call `listener` on every switch, so an app's own strings follow the kit's
 * language picker.
 *
 * @returns a function that removes the listener
 */
export function onLanguage(listener: (code: LanguageCode) => void): () => void {
	listeners.add(listener);

	return () => {
		listeners.delete(listener);
	};
}

/**
 * Merge a tree of strings into a locale; later trees win. This is how an app
 * rewords a kit string: `addStrings('en', { kit: { table: { empty: '…' } } })`.
 */
export function addStrings(code: LanguageCode, tree: LangTree): void {
	dictionaries[code] = merge(dictionaries[code], tree);
	locale.stamp += 1;
}

/**
 * Resolve a string by dot path and fill its `{name}` placeholders. A
 * placeholder without a param is kept as it is, so the omission shows.
 */
export function t(key: string, params?: Record<string, string | number>): string {
	void locale.stamp;

	const text = lookup(dictionaries[locale.code], key) ?? lookup(dictionaries.en, key) ?? key;

	if (!params) {
		return text;
	}

	return text.replace(/\{(\w+)\}/g, (match, name: string) => {
		const value = params[name];

		return value === undefined
			? match
			: String(value);
	});
}

/** A sentence cut at one placeholder: the text before it and the text after. */
export interface SplitText {
	before: string;
	after: string;
}

// a character no translation holds, put where the placeholder goes and cut at
const SLOT_MARK = '\u0000';

/**
 * Resolve a string with one placeholder left open, so markup can stand in it:
 * `{split.before}<DateTime at={x} />{split.after}` keeps the translation's
 * word order around a clickable date.
 *
 * @param key the language key
 * @param slot the placeholder the markup takes (`time` for `{time}`)
 * @param params the sentence's other placeholders
 * @returns the text around the slot; all of it is `before` when the
 *   translation does not name the slot
 */
export function tSplit(key: string, slot: string, params: Record<string, string | number> = {}): SplitText {
	const text = t(key, { ...params, [slot]: SLOT_MARK });
	const at = text.indexOf(SLOT_MARK);

	if (at < 0) {
		return { before: text, after: '' };
	}

	return {
		before: text.slice(0, at),
		after: text.slice(at + SLOT_MARK.length)
	};
}

function lookup(tree: LangTree, key: string): string | undefined {
	let node: string | LangTree | undefined = tree;

	for (const part of key.split('.')) {
		if (typeof node !== 'object' || node === undefined) {
			return undefined;
		}

		node = node[part];
	}

	return typeof node === 'string'
		? node
		: undefined;
}

function merge(base: LangTree, extra: LangTree): LangTree {
	const out: LangTree = { ...base };

	for (const [key, value] of Object.entries(extra)) {
		const existing = out[key];

		out[key] = typeof value === 'object' && typeof existing === 'object'
			? merge(existing, value)
			: value;
	}

	return out;
}
