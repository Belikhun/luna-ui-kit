// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

/**
 * The arithmetic behind `AnimatedNumber`: how a figure eases from what it
 * showed to what it now holds. Kept apart from the component so it is tested
 * without a frame clock.
 */

/** How long a change takes to settle, in milliseconds. */
export const ANIMATED_NUMBER_MS = 1000;

/** Fast at first, settling slowly: the figure lands near its value early and creeps the rest. */
export function easeOutExpo(progress: number): number {
	if (progress >= 1) {
		return 1;
	}

	if (progress <= 0) {
		return 0;
	}

	return 1 - 2 ** (-10 * progress);
}

/**
 * The value shown `progress` (0 to 1) of the way from `from` to `to`. Between
 * two whole numbers it stays whole, so a count never shows a fraction mid-way.
 */
export function tweenValue(from: number, to: number, progress: number): number {
	const value = from + (to - from) * easeOutExpo(progress);

	if (Number.isInteger(from) && Number.isInteger(to)) {
		return Math.round(value);
	}

	return value;
}
