// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

/**
 * `bun run scripts/version.ts X.Y.Z`: sets the package version before a
 * release commit and its `vX.Y.Z` tag. The publish workflow refuses a tag that
 * does not match.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const version = process.argv[2];

if (!version || !/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version)) {
	console.error('usage: bun run scripts/version.ts X.Y.Z');
	process.exit(1);
}

const path = resolve(import.meta.dir, '../package.json');
const pkg = JSON.parse(readFileSync(path, 'utf8')) as { name: string; version: string };

pkg.version = version;
writeFileSync(path, `${JSON.stringify(pkg, null, '\t')}\n`.replace(/\n/g, '\r\n'));
console.log(`${pkg.name} ${version}`);
