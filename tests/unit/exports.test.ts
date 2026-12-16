// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as kit from '../../src/lib/index';
import modules from '../../migration/modules.json';
import pkg from '../../package.json';

const ROOT = resolve(import.meta.dir, '../..');
const LIB = join(ROOT, 'src/lib');
const SCOPE = '@belikhun/luna-ui-kit/';

describe('export map', () => {
	test('the package exposes the documented entry points', () => {
		expect(Object.keys(pkg.exports).sort()).toEqual([
			'.',
			'./*',
			'./components/*.svelte',
			'./fonts/*',
			'./lang/*',
			'./package.json',
			'./shell/*.svelte',
			'./styles/*',
			'./vite'
		]);
	});

	test('every module the migration maps resolves to a kit file', () => {
		const unresolved: string[] = [];

		for (const [from, specifier] of Object.entries(modules.modules)) {
			expect(specifier.startsWith(SCOPE), from).toBe(true);

			const rest = specifier.slice(SCOPE.length);
			const candidates = [rest, `${rest}.ts`, join(rest, 'index.ts')];

			if (!candidates.some((candidate) => existsSync(join(LIB, candidate)))) {
				unresolved.push(`${from} -> ${specifier}`);
			}
		}

		expect(unresolved).toEqual([]);
	});

	test('components/ and shell/ hold no rune modules, which the wildcard exports could not reach', () => {
		for (const dir of ['components', 'shell']) {
			expect(readdirSync(join(LIB, dir)).filter((name) => name.endsWith('.svelte.ts'))).toEqual([]);
		}
	});

	test('the barrel exports every component', () => {
		const names = Object.keys(kit);

		for (const dir of ['components', 'shell']) {
			for (const file of readdirSync(join(LIB, dir)).filter((name) => name.endsWith('.svelte'))) {
				expect(names, file).toContain(file.replace('.svelte', ''));
			}
		}
	});
});
