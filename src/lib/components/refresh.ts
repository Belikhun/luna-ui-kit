// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { kitConfig } from '../config';
import { nextStep, wakeAt } from '../clock.svelte';
import { language, t } from '../i18n.svelte';

// the stamp reads in the active language
const DATE_LOCALES: Record<string, string> = { en: 'en-GB', vi: 'vi-VN' };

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
 * Why a refresh runs. `passive` is an interval tick: the screen updates what is
 * already drawn in place and changes nothing else (no placeholder, no cleared
 * data, selection, page, scroll or open menu; GUIDELINES, R5). A click on
 * "Refresh now" is not passive, and may show its usual busy state.
 */
export interface RefreshReason {
	passive: boolean;
}

/** What an interval tick hands `onrefresh`. */
export const PASSIVE_REFRESH: RefreshReason = Object.freeze({ passive: true });

/** What a click on "Refresh now" hands `onrefresh`. */
export const ACTIVE_REFRESH: RefreshReason = Object.freeze({ passive: false });

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** Under this age a stamp reads "just now" rather than counting seconds. */
const JUST_NOW_MS = 5_000;

/**
 * Relative "last updated" text in the UI language: "just now", "12 sec ago",
 * "5 min ago", "3 h ago", and past a day the absolute date and time. It counts
 * up in whole units, so a stamp reads "1 min ago" from the full minute. A
 * stamp from the future (clock skew between tabs or a server time) reads as
 * just now.
 *
 * Without `now` the text is live: an effect showing it re-runs each second
 * while it counts seconds, each minute while it counts minutes, and so on.
 *
 * @param at epoch ms of the last update, or nothing yet
 * @param now the clock to measure against; omit for a live text
 */
export function formatLastUpdated(at: number | null | undefined, now?: number): string {
	if (!at) {
		return t('kit.refresh.never');
	}

	const current = now ?? Date.now();
	const age = Math.max(0, current - at);

	const unit = age < MINUTE_MS
		? 1_000
		: age < HOUR_MS
			? MINUTE_MS
			: HOUR_MS;

	if (now === undefined && age < DAY_MS) {
		wakeAt(at + nextStep(age, age < JUST_NOW_MS ? JUST_NOW_MS : unit, [JUST_NOW_MS, MINUTE_MS, HOUR_MS, DAY_MS], 'floor'), current);
	}

	if (age < JUST_NOW_MS) {
		return t('kit.refresh.justNow');
	}

	if (age < MINUTE_MS) {
		return t('kit.refresh.secondsAgo', { count: Math.floor(age / 1_000) });
	}

	if (age < HOUR_MS) {
		return t('kit.refresh.minutesAgo', { count: Math.floor(age / MINUTE_MS) });
	}

	if (age < DAY_MS) {
		return t('kit.refresh.hoursAgo', { count: Math.floor(age / HOUR_MS) });
	}

	return formatAbsolute(at);
}

/**
 * The full timestamp, for a stamp older than a day.
 *
 * @param at epoch ms
 */
export function formatAbsolute(at: number): string {
	return new Intl.DateTimeFormat(DATE_LOCALES[language()] ?? 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(at));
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
