// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

/**
 * Named colours for buttons and triangle fields. `primary` is read from the
 * theme (`--primary`) at runtime; the rest are fixed hues. Anything that is
 * not a name passes through as a CSS colour.
 */

/** The primary colour when no theme is loaded. */
export const PRIMARY_FALLBACK = '#ff9900';

/** A name from the palette, or the theme's primary. */
export type PaletteColor =
	| 'primary' | 'white' | 'whitesmoke' | 'pink' | 'green' | 'blue' | 'yellow' | 'orange' | 'red'
	| 'brown' | 'gray' | 'dark' | 'purple' | 'darkGreen' | 'darkBlue' | 'darkYellow' | 'darkRed'
	| 'lightBlue' | 'navyBlue';

/** The fixed hues by name. */
export const PALETTE: Record<string, string> = {
	white: '#ffffff',
	whitesmoke: '#f6f6f6',
	pink: '#ff66aa',
	green: '#49b104',
	blue: '#44aadd',
	yellow: '#f6c21c',
	orange: '#ffa502',
	red: '#dd2d44',
	brown: '#3f313d',
	gray: '#485e74',
	dark: '#1e1e1e',
	purple: '#593790',
	darkGreen: '#0c4207',
	darkBlue: '#032b3d',
	darkYellow: '#444304',
	darkRed: '#440505',
	lightBlue: '#daf3ff',
	navyBlue: '#333d79'
};

/** Where a button face differs from the triangle hue of the same name. */
export const BUTTON_COLORS: Record<string, string> = {
	green: '#88b400',
	dark: '#042430',
	brown: '#231b22'
};

/** Colours light enough that text on them must be dark. */
export const LIGHT_COLORS: ReadonlySet<string> = new Set(['white', 'whitesmoke', 'lightBlue', 'yellow', 'orange']);

/** Colours dark enough that a triangle field lifts its shades instead of varying them. */
export const DARK_COLORS: ReadonlySet<string> = new Set(['brown', 'dark', 'darkRed', 'darkGreen', 'darkBlue']);

/**
 * A palette name, `primary` or any CSS colour, as a value for a `style` attribute.
 *
 * @param name the colour to read
 * @param overrides per-name values that win over the palette (`BUTTON_COLORS`)
 */
export function cssColor(name: string, overrides: Record<string, string> = {}): string {
	if (name === 'primary') {
		return 'var(--primary)';
	}

	return overrides[name] ?? PALETTE[name] ?? name;
}

/** The text colour that reads on a palette colour, as a CSS value. */
export function textOn(name: string): string {
	return LIGHT_COLORS.has(name)
		? 'var(--primary-text)'
		: '#ffffff';
}

/**
 * Resolve a palette name, `primary` or any CSS colour to a concrete colour,
 * which an SVG gradient stop needs.
 *
 * @param name the colour to resolve
 * @param element where to read `--primary` from; the document root by default
 */
export function resolveColor(name: string, element?: Element | null): string {
	const fixed = PALETTE[name];

	if (fixed !== undefined) {
		return fixed;
	}

	if (name === 'primary') {
		if (typeof getComputedStyle !== 'function' || typeof document === 'undefined') {
			return PRIMARY_FALLBACK;
		}

		const raw = getComputedStyle(element ?? document.documentElement).getPropertyValue('--primary').trim();

		return raw || PRIMARY_FALLBACK;
	}

	if (name.startsWith('var(') && typeof getComputedStyle === 'function' && typeof document !== 'undefined') {
		const property = /var\(\s*(--[\w-]+)/.exec(name)?.[1];

		if (property) {
			const raw = getComputedStyle(element ?? document.documentElement).getPropertyValue(property).trim();

			if (raw) {
				return raw;
			}
		}
	}

	return name;
}

/**
 * Lighten a hex or `rgb()` colour towards white.
 *
 * @param color the colour, as `#rgb`, `#rrggbb` or `rgb(…)`
 * @param percent how far towards white, 0 to 100
 */
export function brighten(color: string, percent: number): string {
	const [r, g, b] = toRgb(color);
	const lift = (channel: number): number => Math.round(channel + (255 - channel) * percent / 100);

	return `rgb(${lift(r)}, ${lift(g)}, ${lift(b)})`;
}

function toRgb(color: string): [number, number, number] {
	const rgb = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(color);

	if (rgb) {
		return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
	}

	let hex = color.replace(/^#/, '');

	if (hex.length === 3) {
		hex = hex.replace(/(.)/g, '$1$1');
	}

	return [
		parseInt(hex.slice(0, 2), 16) || 0,
		parseInt(hex.slice(2, 4), 16) || 0,
		parseInt(hex.slice(4, 6), 16) || 0
	];
}
