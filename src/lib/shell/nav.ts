// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

/**
 * The side menu's model: sections of links, and which one the current page
 * belongs to.
 */

/** One side menu link. */
export interface NavItem {
	label: string;
	href: string;
	/** A glyph name; collapsed, the icon is all the menu shows */
	icon: string;
	/** A screen not built yet: shown with a "soon" tag */
	soon?: boolean;
	/** Extra attributes on the link (`data-guide`, `data-testid`) */
	attrs?: Record<string, string>;
}

/** A titled group of links. */
export interface NavSection {
	title: string;
	items: NavItem[];
}

/** One step of the breadcrumb trail; an empty `href` is a step with no page of its own. */
export interface Crumb {
	label: string;
	href: string;
}

/**
 * The item whose `href` is the longest prefix of `path`, matched on whole
 * segments, so `/console/iam/groups` picks "Groups" over "Access management"
 * and `/console/instancesX` picks neither.
 *
 * @param sections the menu
 * @param path the current pathname
 * @returns the item, or null when no link covers the path
 */
export function activeItem(sections: NavSection[], path: string): NavItem | null {
	let best: NavItem | null = null;

	for (const section of sections) {
		for (const item of section.items) {
			const href = item.href.replace(/\/+$/, '');
			const covers = href === ''
				? path === '/' || path === ''
				: path === href || path.startsWith(`${href}/`);

			if (covers && (best === null || href.length > best.href.replace(/\/+$/, '').length)) {
				best = item;
			}
		}
	}

	return best;
}
