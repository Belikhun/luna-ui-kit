// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

/** An assertion that did not hold: the step failed, as opposed to erroring. */
export class AssertFailed extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'AssertFailed';
	}
}

function show(value: unknown): string {
	if (typeof value === 'string') {
		return JSON.stringify(value);
	}

	try {
		return JSON.stringify(value) ?? String(value);
	} catch {
		return String(value);
	}
}

/** Fail unless `actual` equals `expected` (deep, by JSON form). */
export function assertEqual(what: string, actual: unknown, expected: unknown): void {
	if (actual === expected || show(actual) === show(expected)) {
		return;
	}

	throw new AssertFailed(`${what}: expected ${show(expected)}, got ${show(actual)}`);
}

/** Fail unless `value` is truthy. */
export function assertIs(what: string, value: unknown): void {
	if (!value) {
		throw new AssertFailed(`${what}: expected true, got ${show(value)}`);
	}
}

/** Fail when `value` is null or undefined. */
export function assertNotNull(what: string, value: unknown): void {
	if (value === null || value === undefined) {
		throw new AssertFailed(`${what}: expected a value, got ${String(value)}`);
	}
}
