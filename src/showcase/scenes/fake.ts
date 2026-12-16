// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import type { CalendarPoint, Series, SeriesUnit } from '$lib';

const STEP_MS = 60_000;
const STEPS = 60;
const DAY_MS = 86_400_000;

/** The fixed "now" every fake series ends at, so screenshots stay the same. */
export const FAKE_NOW = Date.UTC(2026, 10, 14, 12, 0, 0);

/** A small seeded generator, so a scene draws the same data every run. */
function random(seed: number): () => number {
	let value = seed * 9301 + 49297;

	return () => {
		value = (value * 9301 + 49297) % 233280;

		return value / 233280;
	};
}

/**
 * One hour of minute samples wandering around a base value.
 *
 * @param key the series key
 * @param unit its unit
 * @param seed fixes the shape
 * @param base the middle value
 * @param spread how far it wanders either side
 */
export function series(key: string, unit: SeriesUnit, seed: number, base: number, spread: number): Series {
	const next = random(seed);
	const start = FAKE_NOW - (STEPS - 1) * STEP_MS;
	const points: [number, number | null][] = [];

	for (let index = 0; index < STEPS; index++) {
		points.push([start + index * STEP_MS, Math.max(0, Math.round(base + (next() - 0.5) * 2 * spread))]);
	}

	return { key, unit, points };
}

/**
 * A year of daily readings, some days empty.
 *
 * @param seed fixes the shape
 */
export function calendarPoints(seed: number): CalendarPoint[] {
	const next = random(seed);
	const points: CalendarPoint[] = [];

	for (let day = 0; day < 365; day++) {
		const roll = next();

		if (roll > 0.3) {
			points.push({ at: FAKE_NOW - day * DAY_MS, value: Math.round(roll * 12) });
		}
	}

	return points;
}
