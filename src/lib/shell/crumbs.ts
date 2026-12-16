// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import type { Crumb } from './nav';

/** What `buildCrumbs` reads. */
export interface CrumbInput {
	/** The URL's path */
	pathname: string;
	/** The matched route id (`/items/[id]/edit`); null on an error page */
	routeId: string | null;
	/** The first crumb, the app's home */
	root: Crumb;
	/**
	 * Route ids that have a page of their own. Not every prefix of a URL is a
	 * page; a crumb whose route is missing here is shown without a link, which
	 * is the safe direction to be wrong in.
	 */
	pageRoutes: ReadonlySet<string>;
	/** Labels by route id, for literals whose slug is not the word to show */
	routeLabels?: Readonly<Record<string, string>>;
	/** Labels by literal segment, for verbs that recur under several screens (`new`, `edit`) */
	segmentLabels?: Readonly<Record<string, string>>;
	/** A label a page has lent for a crumb path (`crumbLabel` from `crumbs.svelte`) */
	lent?: (path: string) => string | undefined;
}

/**
 * The breadcrumb trail for a URL. A static segment is a route literal and
 * reads as a noun, so it is title-cased unless a label names it. A dynamic
 * one is a value (an id, a name) and is shown exactly as it is, or the crumb
 * disagrees with every other place the name appears. A lent label wins over
 * both.
 *
 * @param input the URL, its route and the label tables
 * @returns the crumbs, the root first
 */
export function buildCrumbs(input: CrumbInput): Crumb[] {
	const parts = input.pathname.split('/').filter(Boolean);
	const pattern = (input.routeId ?? '').split('/').filter(Boolean);
	const out: Crumb[] = [input.root];

	let path = '';
	let route = '';

	for (let index = 0; index < parts.length; index += 1) {
		const part = parts[index]!;
		const literal = pattern[index];
		const dynamic = literal === undefined || literal.startsWith('[');

		path += `/${part}`;
		route += `/${literal ?? part}`;

		const named = !dynamic
			? input.routeLabels?.[route] ?? input.segmentLabels?.[part]
			: undefined;
		const fallback = !dynamic && /^[a-z]+$/.test(part)
			? part.charAt(0).toUpperCase() + part.slice(1)
			: part;
		const label = input.lent?.(path) ?? named ?? fallback;

		out.push({
			label,
			href: input.pageRoutes.has(route)
				? path
				: ''
		});
	}

	return out;
}
