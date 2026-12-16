// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

/**
 * Move a console onto the kit: `bun run scripts/migrate-console.ts <console root> [--dry]`.
 *
 * For every `.svelte`, `.ts` and `.js` file under `<root>/web/src`:
 *
 * - an import (static, dynamic, `import type`, `export … from`) whose `$lib/…`
 *   or relative specifier resolves to a file listed in `migration/modules.json`
 *   is pointed at the kit's deep path;
 * - an import from a `partial` module is split: the names the kit now carries
 *   come from the kit, the rest stay where they were.
 *
 * Then the moved files and the console's static font directories are deleted,
 * every remaining specifier that still reaches a deleted file is reported
 * (never fixed by guesswork), and each key of `migration/keys.json` is dropped
 * from `<root>/src/lang/{en,vi}/web.json` when no remaining source reads it,
 * literally or under a prefix it builds a key from.
 *
 * Each file keeps its own line endings. With `--dry` nothing is written; the
 * report says what would change.
 */

import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

interface PartialModule {
	specifier: string;
	names: string[];
}

interface ModuleMap {
	modules: Record<string, string>;
	partial: Record<string, PartialModule>;
	static: string[];
}

type Tree = { [key: string]: string | Tree };

const KIT = resolve(import.meta.dir, '..');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const rootArg = args.find((arg) => !arg.startsWith('--'));

if (!rootArg) {
	console.error('usage: bun run scripts/migrate-console.ts <console root> [--dry]');
	process.exit(1);
}

const ROOT = resolve(rootArg);
const WEB_SRC = join(ROOT, 'web', 'src');
const LIB = join(WEB_SRC, 'lib');

if (!existsSync(LIB)) {
	console.error(`no web/src/lib under ${ROOT}`);
	process.exit(1);
}

const map = JSON.parse(readFileSync(join(KIT, 'migration', 'modules.json'), 'utf8')) as ModuleMap;
const keyMap = JSON.parse(readFileSync(join(KIT, 'migration', 'keys.json'), 'utf8')) as Record<string, string>;

/** Every file under a directory with one of the given extensions. */
function walk(dir: string, pattern: RegExp): string[] {
	const out: string[] = [];

	for (const entry of readdirSync(dir)) {
		const path = join(dir, entry);

		if (entry === 'node_modules' || entry.startsWith('.svelte-kit')) {
			continue;
		}

		if (statSync(path).isDirectory()) {
			out.push(...walk(path, pattern));

			continue;
		}

		if (pattern.test(entry)) {
			out.push(path);
		}
	}

	return out;
}

/** The file a specifier names, relative to `web/src/lib`, or null when it is outside it. */
function libPath(spec: string, from: string): string | null {
	let absolute: string;

	if (spec === '$lib' || spec.startsWith('$lib/')) {
		absolute = join(LIB, spec.slice(4));
	} else if (spec.startsWith('./') || spec.startsWith('../')) {
		absolute = resolve(dirname(from), spec);
	} else {
		return null;
	}

	const rel = relative(LIB, absolute);

	if (rel.startsWith('..')) {
		return null;
	}

	return rel;
}

/** The key of `table` (a modules or partial map) a specifier resolves to, if any. */
function lookup(spec: string, from: string, table: Record<string, unknown>): string | null {
	const rel = libPath(spec, from);

	if (rel === null) {
		return null;
	}

	const bare = rel.replace(/\.js$/, '');

	for (const candidate of [rel, bare, `${bare}.ts`, `${bare}.js`, `${bare}/index.ts`]) {
		if (candidate in table) {
			return candidate;
		}
	}

	return null;
}

const movedFiles = new Set(Object.keys(map.modules).map((key) => join(LIB, key)));
const sources = walk(WEB_SRC, /\.(svelte|ts|js)$/);
const remaining = sources.filter((file) => !movedFiles.has(file));
const contents = new Map<string, string>();
const report: string[] = [];
let rewrittenFiles = 0;
let rewrittenImports = 0;

// `from '…'`, `import '…'` and `import('…')`
const SPECIFIER = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])([^'"\n]+)\2/g;
// a named import from one module, the shape a partial module is split in
const NAMED_IMPORT = /\bimport\s+(type\s+)?\{([^}]*)\}\s*from\s*(['"])([^'"\n]+)\3(\s*;)?/g;

for (const file of remaining) {
	const original = readFileSync(file, 'utf8');
	const eol = original.includes('\r\n')
		? '\r\n'
		: '\n';
	let text = original;

	// split imports of partial modules first, while their specifiers are untouched
	text = text.replace(NAMED_IMPORT, (statement: string, typeOnly: string | undefined, clause: string, quote: string, spec: string, semi: string | undefined, offset: number, whole: string) => {
		const key = lookup(spec, file, map.partial);

		if (key === null) {
			return statement;
		}

		const partial = map.partial[key]!;
		const names = clause.split(',').map((part) => part.trim()).filter(Boolean);
		const kitNames: string[] = [];
		const ownNames: string[] = [];

		for (const name of names) {
			const bare = name.replace(/^type\s+/, '').split(/\s+as\s+/)[0]!.trim();

			if (partial.names.includes(bare)) {
				kitNames.push(name);
			} else {
				ownNames.push(name);
			}
		}

		if (kitNames.length === 0) {
			return statement;
		}

		rewrittenImports += 1;

		const end = semi ?? '';
		const lead = typeOnly ?? '';
		const kitImport = `import ${lead}{ ${kitNames.join(', ')} } from ${quote}${partial.specifier}${quote}${end}`;

		if (ownNames.length === 0) {
			return kitImport;
		}

		// the statement's indentation is whatever precedes it on its line
		const lineStart = whole.lastIndexOf('\n', offset) + 1;
		const indent = /^[\t ]*/.exec(whole.slice(lineStart))?.[0] ?? '';

		return `${kitImport}${eol}${indent}import ${lead}{ ${ownNames.join(', ')} } from ${quote}${spec}${quote}${end}`;
	});

	text = text.replace(SPECIFIER, (whole, lead: string, quote: string, spec: string) => {
		const key = lookup(spec, file, map.modules);

		if (key === null) {
			const partialKey = lookup(spec, file, map.partial);

			if (partialKey !== null && !/\bfrom\s*$/.test(lead)) {
				report.push(`${relative(ROOT, file)}: ${spec} is imported whole; split it by hand`);
			}

			return whole;
		}

		rewrittenImports += 1;

		return `${lead}${quote}${map.modules[key]}${quote}`;
	});

	contents.set(file, text);

	if (text !== original) {
		rewrittenFiles += 1;

		if (!dry) {
			writeFileSync(file, text);
		}
	}
}

// what still reaches a deleted file: a specifier form the rewrite does not know,
// a glob, a `?raw` or `?url` import
for (const [file, text] of contents) {
	for (const match of text.matchAll(/['"`]([^'"`\n]+)['"`]/g)) {
		const spec = match[1]!.replace(/\?.*$/, '');
		const key = lookup(spec, file, map.modules);

		if (key !== null) {
			report.push(`${relative(ROOT, file)}: still names ${spec}`);
		}
	}

	if (/import\.meta\.glob\(/.test(text)) {
		report.push(`${relative(ROOT, file)}: import.meta.glob; check it does not expect a moved file`);
	}
}

// moved files and the static fonts
let deleted = 0;

for (const file of movedFiles) {
	if (!existsSync(file)) {
		continue;
	}

	deleted += 1;

	if (!dry) {
		rmSync(file);
	}
}

for (const name of map.static) {
	const dir = join(ROOT, 'web', 'static', name);

	if (!existsSync(dir)) {
		continue;
	}

	console.log(`${dry ? 'would delete' : 'deleted'} web/static/${name}`);

	if (!dry) {
		rmSync(dir, { recursive: true, force: true });
	}
}

// language keys the moved files read and nothing else does
const langSources = [
	...remaining.map((file) => contents.get(file) ?? ''),
	...(existsSync(join(ROOT, 'src'))
		? walk(join(ROOT, 'src'), /\.(svelte|ts|js)$/).map((file) => readFileSync(file, 'utf8'))
		: [])
];
const literal = new Set<string>();
const builtPrefixes = new Set<string>();

for (const text of langSources) {
	for (const match of text.matchAll(/["'`](web\.[A-Za-z0-9_.-]+)["'`]/g)) {
		literal.add(match[1]!);
	}

	for (const match of text.matchAll(/`(web\.[A-Za-z0-9_.-]*?)\.?\$\{/g)) {
		builtPrefixes.add(match[1]!.replace(/\.$/, ''));
	}
}

/** Whether any remaining source reads a key, literally or under a prefix it builds keys from. */
function stillRead(key: string): boolean {
	if (literal.has(key)) {
		return true;
	}

	for (const prefix of builtPrefixes) {
		if (key === prefix || key.startsWith(`${prefix}.`)) {
			return true;
		}
	}

	return false;
}

/** Delete a dot path from a tree, and any object it leaves empty. */
function drop(tree: Tree, path: string[]): boolean {
	const [head, ...rest] = path;

	if (head === undefined || !(head in tree)) {
		return false;
	}

	if (rest.length === 0) {
		delete tree[head];

		return true;
	}

	const child = tree[head];

	if (typeof child !== 'object') {
		return false;
	}

	const done = drop(child, rest);

	if (done && Object.keys(child).length === 0) {
		delete tree[head];
	}

	return done;
}

for (const locale of ['en', 'vi']) {
	const path = join(ROOT, 'src', 'lang', locale, 'web.json');

	if (!existsSync(path)) {
		continue;
	}

	const original = readFileSync(path, 'utf8');
	const eol = original.includes('\r\n')
		? '\r\n'
		: '\n';
	const tree = JSON.parse(original) as Tree;
	let dropped = 0;

	for (const key of Object.keys(keyMap)) {
		if (stillRead(key)) {
			continue;
		}

		// keys are stored without the `web.` domain inside web.json
		if (drop(tree, key.split('.').slice(1))) {
			dropped += 1;
		}
	}

	console.log(`${dry ? 'would drop' : 'dropped'} ${dropped} keys from src/lang/${locale}/web.json`);

	if (!dry && dropped > 0) {
		writeFileSync(path, `${JSON.stringify(tree, null, '\t')}\n`.replace(/\n/g, eol));
	}
}

console.log(`${dry ? 'would rewrite' : 'rewrote'} ${rewrittenImports} imports in ${rewrittenFiles} files`);
console.log(`${dry ? 'would delete' : 'deleted'} ${deleted} moved files`);

if (report.length > 0) {
	console.log('');
	console.log('needs a look:');

	for (const line of report) {
		console.log(`  ${line}`);
	}
}
