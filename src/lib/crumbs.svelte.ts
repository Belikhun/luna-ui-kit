// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

/**
 * Labels a page lends the breadcrumb for a segment it knows better than the
 * layout does.
 *
 * The trail is derived from the URL, which is enough for almost every segment: a
 * route literal is a noun and a dynamic one is a value shown as configured. Some
 * segments are neither: a tab whose name depends on the item it belongs to, which
 * the layout has no way to know; only the screen under it does.
 *
 * Keyed by the full path of the crumb, so a label set for one item cannot be read
 * for another, and so it works for an *intermediate* crumb as well as the current
 * one (`/items/<name>/parts` stays a link on a part's own page).
 *
 * A page that sets one must clear it on destroy: the layout outlives every page
 * inside it, and a label left behind would caption the next item's crumb with
 * the last one's word.
 */
const labels = $state<Record<string, string>>({});

/** The label a page has lent for this crumb path, when there is one. */
export function crumbLabel(path: string): string | undefined {
	return labels[path];
}

/** Lend the breadcrumb a label for one crumb path. */
export function setCrumbLabel(path: string, label: string): void {
	labels[path] = label;
}

/** Take it back, which every page that sets one owes on destroy. */
export function clearCrumbLabel(path: string): void {
	delete labels[path];
}
