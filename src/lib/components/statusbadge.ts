// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

/**
 * What a state looks like, shared by `StatusBadge` and the popover rows of
 * `InfoPopover`: a colour and an icon per state word.
 */

/** Structured popover row: a nested state icon + name, with secondary detail. */
export interface StatusDetailRow {
	state: string;
	label: string;
	detail?: string;
}

/** What a popover holds: plain lines, or state rows. */
export type PopoverDetail = string | Array<string | StatusDetailRow>;

/** How one state word is drawn. */
export interface StateStyle {
	color: string;
	icon: string;
	spin?: boolean;
}

/** The look of a state word nobody declared. */
export const FALLBACK_STYLE: StateStyle = { color: 'var(--text-secondary)', icon: 'circleQuestion' };

/** The state words the kit knows; `registerStatusTones` adds an app's own. */
export const STATE_STYLES: Record<string, StateStyle> = {
	running: { color: 'var(--success)', icon: 'circleCheck' },
	// asleep but still up, and wakes on its own when needed: calm blue, not amber
	paused: { color: 'var(--info)', icon: 'circlePause' },
	ok: { color: 'var(--success)', icon: 'circleCheck' },
	passed: { color: 'var(--success)', icon: 'circleCheck' },
	stopped: { color: 'var(--text-secondary)', icon: 'ban' },
	failed: { color: 'var(--error)', icon: 'circleXMark' },
	incompatible: { color: 'var(--error)', icon: 'circleXMark' },
	error: { color: 'var(--error)', icon: 'circleXMark' },
	starting: { color: 'var(--text-secondary)', icon: 'rotate', spin: true },
	stopping: { color: 'var(--warning)', icon: 'rotate', spin: true },
	restarting: { color: 'var(--text-secondary)', icon: 'rotate', spin: true },
	// not asked for: the thing went down on its own and is waiting to be
	// relaunched, which is worth an amber rather than the neutral spinner
	'auto-restarting': { color: 'var(--warning)', icon: 'rotate', spin: true },
	provisioning: { color: 'var(--link)', icon: 'rotate', spin: true },
	deleting: { color: 'var(--warning)', icon: 'rotate', spin: true },
	pending: { color: 'var(--text-secondary)', icon: 'rotate', spin: true },
	// begun loading: amber to match its slice of a distribution bar, spinning
	// because it is a phase that resolves on its own
	loading: { color: 'var(--warning)', icon: 'rotate', spin: true },
	warning: { color: 'var(--warning)', icon: 'triangleExclamation' },
	// an error group still waiting for someone: amber, but a circle so it never reads as a warning sign
	open: { color: 'var(--warning)', icon: 'circleExclamation' },
	// a 3xx answer: neither good nor bad, the visitor was sent elsewhere
	redirect: { color: 'var(--text-secondary)', icon: 'arrowRight' },
	// a plain statement of fact rather than a state: a linked identity, an
	// ordinary entry in an audit trail, a note beside a title
	info: { color: 'var(--info)', icon: 'circleInfo' },
	unknown: { color: 'var(--text-secondary)', icon: 'circleQuestion' },
	// a pipeline run and its jobs and steps, as GitHub Actions marks them:
	// waiting in amber, going in blue, then a plain outcome
	queued: { color: 'var(--warning)', icon: 'hourglassClock' },
	'in-progress': { color: 'var(--link)', icon: 'rotate', spin: true },
	success: { color: 'var(--success)', icon: 'circleCheck' },
	failure: { color: 'var(--error)', icon: 'circleXMark' },
	cancelled: { color: 'var(--text-secondary)', icon: 'ban' },
	skipped: { color: 'var(--text-secondary)', icon: 'minusCircle' },
	superseded: { color: 'var(--text-secondary)', icon: 'forward' },
	external: { color: 'var(--text-secondary)', icon: 'externalLink' },
	// a firewall's answer for a connection: let through by a rule, or turned away
	allow: { color: 'var(--success)', icon: 'circleCheck' },
	deny: { color: 'var(--error)', icon: 'ban' }
};

/**
 * Teach the kit an app's own state words, or restyle one it knows. A badge's
 * label is the string `kit.status.<state>`, so add one with `addStrings` too.
 *
 * @param tones state word to its look; later calls win
 */
export function registerStatusTones(tones: Record<string, StateStyle>): void {
	Object.assign(STATE_STYLES, tones);
}

/** The look of a state word, or the neutral one for a word nobody declared. */
export function stateStyle(state: string): StateStyle {
	return STATE_STYLES[state] ?? FALLBACK_STYLE;
}
