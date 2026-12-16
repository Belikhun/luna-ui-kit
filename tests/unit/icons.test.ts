// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { STATE_STYLES } from '../../src/lib/components/statusbadge';

const ROOT = resolve(import.meta.dir, '../..');
const CSS = readFileSync(join(ROOT, 'src/lib/fonts/FontAwesome/FontAwesome.css'), 'utf8');
const MAPPED = new Set([...CSS.matchAll(/data-icon="([A-Za-z0-9]+)"/g)].map((match) => match[1]!));

function files(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);

		return statSync(path).isDirectory()
			? files(path)
			: /\.(ts|svelte)$/.test(name) ? [path] : [];
	});
}

describe('icons', () => {
	test('the glyph map is not empty', () => {
		expect(MAPPED.size).toBeGreaterThan(300);
	});

	test('every literal icon name in the kit and the showcase has a glyph', () => {
		const missing = new Set<string>();

		for (const file of [...files(join(ROOT, 'src/lib')), ...files(join(ROOT, 'src/showcase'))]) {
			const source = readFileSync(file, 'utf8');
			const pattern = /(?:\bicon|\bname|hrefIcon)(?:=|:\s*)["']([a-z][A-Za-z0-9]*)["']/g;

			for (const match of source.matchAll(pattern)) {
				if (/<Icon\b|icon/i.test(source.slice(Math.max(0, match.index! - 40), match.index! + 6)) && !MAPPED.has(match[1]!)) {
					missing.add(`${match[1]} (${file.slice(ROOT.length + 1)})`);
				}
			}
		}

		expect([...missing]).toEqual([]);
	});

	test('every status tone has a glyph', () => {
		for (const [state, style] of Object.entries(STATE_STYLES)) {
			expect(MAPPED.has(style.icon), state).toBe(true);
		}
	});
});
