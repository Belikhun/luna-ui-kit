// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { kitConfig } from '../config';
import { language } from '../i18n.svelte';

// the stamp reads in the active language
const DATE_LOCALES: Record<string, string> = { en: 'en-US', vi: 'vi-VN' };

// both consoles saved intervals under this prefix before the kit had a
// storage prefix of its own; still read, so nobody's choice is lost
const LEGACY_PREFIX = 'luna.refresh.';

function intervalKey(storageKey: string): string {
	return `${kitConfig().storagePrefix}.refresh.${storageKey}`;
}

/** Auto-refresh intervals offered by RefreshControl; labels are i18n keys. */
export const REFRESH_INTERVALS: Array<{ label: string; ms: number }> = [
	{ label: 'kit.refresh.off', ms: 0 },
	{ label: 'kit.refresh.s5', ms: 5_000 },
	{ label: 'kit.refresh.s10', ms: 10_000 },
	{ label: 'kit.refresh.m1', ms: 60_000 },
	{ label: 'kit.refresh.m5', ms: 300_000 },
	{ label: 'kit.refresh.m15', ms: 900_000 }
];

/** The interval a control starts on when nothing was saved. */
export const DEFAULT_REFRESH_MS = 10_000;

/**
 * Absolute timestamp in the console's format and language, e.g.
 * "August 1, 2026, 13:38 (UTC+7:00)".
 */
export function formatLastUpdated(at: number | null): string {
	if (!at) {
		return '—';
	}

	const when = new Date(at);
	const locale = DATE_LOCALES[language()] ?? 'en-US';
	const date = when.toLocaleDateString(locale, {
		month: 'long',
		day: 'numeric',
		year: 'numeric'
	});

	const time = when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

	// getTimezoneOffset is minutes *behind* UTC, so the sign is inverted here
	const offsetMin = -when.getTimezoneOffset();
	const sign = offsetMin < 0 ? '-' : '+';
	const abs = Math.abs(offsetMin);
	const zone = `UTC${sign}${Math.floor(abs / 60)}:${String(abs % 60).padStart(2, '0')}`;

	return `${date}, ${time} (${zone})`;
}

/** Read a stored refresh interval, ignoring anything not on the offered list. */
export function loadInterval(storageKey: string | undefined): number {
	if (!storageKey || typeof localStorage === 'undefined') {
		return DEFAULT_REFRESH_MS;
	}

	let raw: string | null = null;

	try {
		raw = localStorage.getItem(intervalKey(storageKey)) ?? localStorage.getItem(`${LEGACY_PREFIX}${storageKey}`);
	} catch {
		// storage blocked: the default interval applies
	}

	const ms = raw === null ? NaN : Number(raw);

	return REFRESH_INTERVALS.some((interval) => interval.ms === ms) ? ms : DEFAULT_REFRESH_MS;
}

/** Persist a refresh interval. Controls without a storage key are not remembered. */
export function saveInterval(storageKey: string | undefined, ms: number): void {
	if (!storageKey || typeof localStorage === 'undefined') {
		return;
	}

	try {
		localStorage.setItem(intervalKey(storageKey), String(ms));
	} catch {
		// storage full or blocked: the choice simply is not remembered
	}
}
