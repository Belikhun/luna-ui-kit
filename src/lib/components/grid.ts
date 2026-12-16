// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

/** Cell definition for InfoGrid. */
export interface InfoCell {
	id?: string;
	label: string;
	value?: string | number | null;
	copyable?: boolean;
	/** What the copy button copies, when it is not the shown value (a full commit hash) */
	copyValue?: string;
	/** value rendering style */
	style?: 'default' | 'heading' | 'code' | 'mono';
	colSpan?: number | 'all';
	help?: string;
	/** renders the value as a navigating link */
	href?: string;
	/** the link leaves this screen for another, so it carries the external mark */
	leaves?: boolean;
	/**
	 * the value is this moment: rendered by `DateTime`, so the card with every
	 * reading of it opens on click; `value` (if any) is the text it shows
	 */
	time?: number | string | Date | null;
}
