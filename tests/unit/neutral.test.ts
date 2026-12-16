// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '../..');
const SKIP = new Set(['node_modules', 'dist', 'build', '.svelte-kit', '.git', 'test-results', 'fonts', 'bun.lock']);

// spelled in pieces, so this file never matches itself
const BANNED = [
	['clo', 'ver'],
	['vid', 'ea'],
	['vlo', 'om'],
	['loo', 'mi'],
	['har', 'bor'],
	['mèo', ' béo'],
	['mine', 'craft']
].map((parts) => parts.join(''));

function files(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		if (SKIP.has(name)) {
			return [];
		}

		const path = join(dir, name);

		return statSync(path).isDirectory()
			? files(path)
			: [path];
	});
}

describe('neutral names', () => {
	test('no product or tenant name appears anywhere in the repository', () => {
		const hits: string[] = [];

		for (const file of files(ROOT)) {
			const text = readFileSync(file, 'utf8').toLowerCase();

			for (const word of BANNED) {
				if (text.includes(word)) {
					hits.push(`${word} in ${file.slice(ROOT.length + 1)}`);
				}
			}
		}

		expect(hits).toEqual([]);
	});
});
