// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import en from '../../src/lib/lang/en.json';
import vi from '../../src/lib/lang/vi.json';
import showEn from '../../src/showcase/lang/en.json';
import showVi from '../../src/showcase/lang/vi.json';

type Tree = { [key: string]: string | Tree };

function keys(tree: Tree, prefix = ''): string[] {
	return Object.entries(tree).flatMap(([key, value]) => typeof value === 'string'
		? [`${prefix}${key}`]
		: keys(value, `${prefix}${key}.`));
}

function files(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);

		return statSync(path).isDirectory()
			? files(path)
			: /\.(ts|svelte)$/.test(name) ? [path] : [];
	});
}

describe('language files', () => {
	test('en and vi hold the same kit keys', () => {
		expect(keys(vi as Tree).sort()).toEqual(keys(en as Tree).sort());
	});

	test('en and vi hold the same showcase keys', () => {
		expect(keys(showVi as Tree).sort()).toEqual(keys(showEn as Tree).sort());
	});

	test('no string is empty', () => {
		for (const tree of [en, vi] as Tree[]) {
			for (const key of keys(tree)) {
				const value = key.split('.').reduce<string | Tree | undefined>((node, part) => (node as Tree | undefined)?.[part], tree);
				expect(value, key).not.toBe('');
			}
		}
	});

	test('every literal kit key in src/lib exists', () => {
		const known = new Set(keys(en as Tree));
		const missing: string[] = [];

		for (const file of files(resolve(import.meta.dir, '../../src/lib'))) {
			const text = readFileSync(file, 'utf8');

			for (const match of text.matchAll(/["'`](kit\.[A-Za-z0-9_.-]+)["'`]/g)) {
				const key = match[1]!;

				if (!known.has(key) && !/\.(json|ts|js|svelte|scss|css)$/.test(key)) {
					missing.push(`${key} (${file})`);
				}
			}
		}

		expect(missing).toEqual([]);
	});
});
