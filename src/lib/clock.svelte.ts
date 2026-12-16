// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

/**
 * A live clock for relative times ("12 sec ago", "3 min ago").
 *
 * A formatter reads `Date.now()`, formats, then tells the clock through
 * `wakeAt()` the moment its text next changes. Effects that did so re-run at
 * that moment and no sooner, so "12 sec ago" ticks every second while
 * "3 h ago" sleeps for an hour. Waits are grouped in lanes by how far off
 * they are, each lane holding one timer for its earliest wait: a text that
 * changes every second never makes the hour-old ones re-run.
 *
 * Outside an effect (an event handler, a test) nothing is scheduled; the
 * formatter just reads the current time.
 */

/** setTimeout overflows past ~24.8 days; a long wait wakes early and goes back to sleep. */
const LONGEST_WAIT_MS = 86_400_000;

/**
 * Readers depend on `version`; the timer bumps it at the earliest wait. The
 * timer fires once: readers still there ask for their next wait when they
 * re-run, so one that went away costs at most a single extra turn.
 */
class Lane {
	#version = $state(0);
	#deadline = Infinity;
	#timer: ReturnType<typeof setTimeout> | null = null;

	wake(deadline: number, now: number): void {
		void this.#version;

		if (deadline >= this.#deadline) {
			return;
		}

		if (this.#timer !== null) {
			clearTimeout(this.#timer);
		}

		this.#deadline = deadline;
		this.#timer = setTimeout(() => {
			this.#timer = null;
			this.#deadline = Infinity;
			this.#version++;
		}, Math.min(Math.max(0, deadline - now), LONGEST_WAIT_MS));
	}
}

/** Lanes by how far off the wait is: under 2 seconds, 2 minutes, 2 hours, and the rest. */
const LANES: Array<[number, Lane]> = [
	[2_000, new Lane()],
	[120_000, new Lane()],
	[7_200_000, new Lane()],
	[Infinity, new Lane()]
];

/**
 * Re-run the calling effect at `deadline` (epoch ms), when the text it just
 * formatted from `now` changes. Null means the text never changes.
 *
 * @param deadline when the text changes, or null
 * @param now the time the text was formatted from
 */
export function wakeAt(deadline: number | null, now: number): void {
	// outside an effect nobody would re-run
	if (deadline === null || !Number.isFinite(deadline) || !$effect.tracking()) {
		return;
	}

	const wait = deadline - now;
	const lane = LANES.find(([limit]) => wait < limit)![1];

	lane.wake(deadline, now);
}

/**
 * The first moment after `elapsed` (ms, negative for a time still ahead) at
 * which a value rounded to `unit` steps, or one of `thresholds` is crossed,
 * whichever comes first. Works out when a relative text changes without
 * formatting it again and again.
 *
 * @param elapsed time since the moment, in ms
 * @param unit the size of the step the text counts in
 * @param thresholds ages where the wording changes (seconds to minutes)
 * @param rounding how the text rounds its count
 */
export function nextStep(elapsed: number, unit: number, thresholds: number[] = [], rounding: 'round' | 'floor' = 'round'): number {
	const offset = rounding === 'round'
		? 0.5
		: 0;
	let next = (Math.floor(elapsed / unit + offset) + 1 - offset) * unit;

	for (const threshold of thresholds) {
		if (threshold > elapsed && threshold < next) {
			next = threshold;
		}
	}

	return next;
}
