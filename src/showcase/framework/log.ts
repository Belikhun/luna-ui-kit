// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import type { Report, StepStatus } from './types';

/**
 * The run's progress in the browser console, as the legacy test page printed
 * it: a line when a run starts, a folding group per test group, one line per
 * step with how it went, and the tally at the end. Developer output, so it is
 * English and never goes through the language files.
 *
 * Nothing here calls `console.error`: the runner reads that as a page error
 * and marks the step errored, so a failure is a warning instead.
 */

type Status = StepStatus | 'broken';

const COLOURS: Record<Status, string> = {
	ready: '#8b95a5',
	running: '#4fb3ff',
	passed: '#2fbf71',
	failed: '#ff5c5c',
	errored: '#ff5c5c',
	skipped: '#8b95a5',
	broken: '#ffb020'
};

const MARKS: Record<Status, string> = {
	ready: '○',
	running: '▶',
	passed: '✓',
	failed: '✗',
	errored: '!',
	skipped: '↷',
	broken: '⚠'
};

const TAG = 'color: #4fb3ff; font-weight: bold';
const DIM = 'color: #8b95a5';

/** What a logged step carries; the fields of a step result the line shows. */
export interface LoggedStep {
	status: StepStatus;
	ms: number;
	checks?: number;
	message?: string;
}

function badge(status: Status): string {
	return `color: ${COLOURS[status]}; font-weight: bold`;
}

/** A run starts: how many groups it covers, and from where. */
export function logRunStart(groups: number, from: string): void {
	console.log(`%c[kit-tests]%c run ${groups} ${groups === 1 ? 'group' : 'groups'} from ${from}`, TAG, '');
}

/** A group starts; its steps log inside it until {@link logGroupEnd}. */
export function logGroupStart(sceneId: string, groupId: string, name: string): void {
	console.group(`%c[kit-tests]%c ${sceneId} / ${groupId}%c  ${name}`, TAG, 'font-weight: bold', DIM);
}

/** The group's stage did not load, so none of its steps ran. */
export function logGroupBroken(message: string): void {
	console.warn(`%c${MARKS.broken} stage did not load%c  ${message}`, badge('broken'), '');
}

/** The group is done. */
export function logGroupEnd(): void {
	console.groupEnd();
}

/** One step's outcome: mark, number, name, then its time, checks and why it failed. */
export function logStep(number: string, name: string, result: LoggedStep, rerun = false): void {
	const facts = [
		result.status,
		result.ms > 0 ? `${result.ms} ms` : null,
		result.checks ? `${result.checks} ${result.checks === 1 ? 'check' : 'checks'}` : null,
		rerun ? 'rerun' : null
	].filter(Boolean).join(' · ');

	const text = `%c${MARKS[result.status]} ${number}%c ${name}  %c${facts}`;
	const styles = [badge(result.status), '', DIM];

	if (result.status === 'failed' || result.status === 'errored') {
		console.warn(`${text}\n%c${result.message ?? ''}`, ...styles, `color: ${COLOURS.failed}`);
	} else if (result.status === 'skipped' && result.message) {
		console.log(`${text} %c(${result.message})`, ...styles, DIM);
	} else {
		console.log(text, ...styles);
	}
}

/** The run is over: the tally, in the colour of how it went, and how long it took. */
export function logRunEnd(report: Report, ms: number): void {
	const bad = report.failed + report.errored + report.broken;
	const tally = `${report.passed} passed · ${report.failed} failed · ${report.skipped} skipped · ${report.errored} errored · ${report.broken} broken`;
	const verdict: Status = bad > 0 ? 'failed' : 'passed';
	const line = `%c[kit-tests]%c ${MARKS[verdict]} ${tally}%c  ${report.total} steps in ${(ms / 1000).toFixed(1)} s`;

	if (bad > 0) {
		console.warn(line, TAG, badge(verdict), DIM);
	} else {
		console.log(line, TAG, badge(verdict), DIM);
	}
}
