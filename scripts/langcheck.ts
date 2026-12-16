// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

/**
 * Check the language files against the code that reads them.
 *
 * Trees: `src/lib/lang/<locale>.json` (root key `kit`) and, when present, the
 * showcase's own `src/showcase/lang/<locale>.json` (root key `showcase`).
 *
 * A key is "used" when the source holds it as a string literal (`t('kit.x.y')`,
 * or a field holding the key), or when it sits under a prefix the source builds
 * a key from (`` `kit.status.${state}` `` keeps all of `kit.status`). Reports
 * keys the code uses that English lacks, keys one locale has and the other does
 * not, and, with `--prune`, removes every key nothing uses from both locales.
 *
 * Exits 1 when anything is missing or mismatched, so it can gate a build.
 */

import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '..');
const SOURCES = [join(ROOT, 'src')];
const LANG_DIRS = [join(ROOT, 'src', 'lib', 'lang'), join(ROOT, 'src', 'showcase', 'lang')].filter((dir) => existsSync(dir));
const LOCALES = ['en', 'vi'] as const;
const NAMESPACES = 'kit|showcase';

type Tree = { [key: string]: string | Tree };

/** Every source file under a directory, skipping the language files themselves. */
function sourceFiles(dir: string): string[] {
	const out: string[] = [];

	for (const entry of readdirSync(dir)) {
		const path = join(dir, entry);

		if (LANG_DIRS.includes(path)) {
			continue;
		}

		if (statSync(path).isDirectory()) {
			out.push(...sourceFiles(path));

			continue;
		}

		if (/\.(ts|svelte|js)$/.test(entry)) {
			out.push(path);
		}
	}

	return out;
}

/** Flatten a tree into dot paths. */
function flatten(tree: Tree, prefix: string, out: Map<string, string>): void {
	for (const [key, value] of Object.entries(tree)) {
		const path = prefix
			? `${prefix}.${key}`
			: key;

		if (typeof value === 'string') {
			out.set(path, value);
		} else {
			flatten(value, path, out);
		}
	}
}

/** Rebuild a tree from dot paths, keeping the order the paths come in. */
function unflatten(entries: Iterable<[string, string]>): Tree {
	const tree: Tree = {};

	for (const [path, value] of entries) {
		const parts = path.split('.');
		let node = tree;

		for (const part of parts.slice(0, -1)) {
			node[part] ??= {};
			node = node[part] as Tree;
		}

		node[parts[parts.length - 1]!] = value;
	}

	return tree;
}

// a file name such as "en.json" matches the key shape and is not one
const isFileName = (key: string): boolean => /\.(json|ts|js|svelte|scss|css)$/.test(key);

const literalKeys = new Set<string>();
const prefixes = new Set<string>();

/** Whether a key sits under a built prefix: a subtree, or a key family completed in place (`kit.x.y_`). */
function under(key: string, prefix: string): boolean {
	const family = prefix.endsWith('_')
		? prefix
		: `${prefix}.`;

	return key === prefix || key.startsWith(family);
}

const keyPattern = new RegExp(`["'\`]((?:${NAMESPACES})\\.[A-Za-z0-9_.-]+)["'\`]`, 'g');
const templatePattern = new RegExp(`\`((?:${NAMESPACES})\\.[A-Za-z0-9_.-]*?)\\.?\\$\\{`, 'g');

for (const dir of SOURCES) {
	for (const file of sourceFiles(dir)) {
		const text = await Bun.file(file).text();

		for (const match of text.matchAll(keyPattern)) {
			if (!isFileName(match[1]!)) {
				literalKeys.add(match[1]!);
			}
		}

		for (const match of text.matchAll(templatePattern)) {
			prefixes.add(match[1]!.replace(/\.$/, ''));
		}
	}
}

const isUsed = (key: string): boolean =>
	literalKeys.has(key) || [...prefixes].some((prefix) => under(key, prefix));

const prune = process.argv.includes('--prune');
const locales = new Map<string, Map<string, string>>();
let faults = 0;

for (const locale of LOCALES) {
	const flat = new Map<string, string>();

	for (const dir of LANG_DIRS) {
		const tree = (await Bun.file(join(dir, `${locale}.json`)).json()) as Tree;

		flatten(tree, '', flat);
	}

	locales.set(locale, flat);
}

const english = locales.get('en')!;

for (const key of [...literalKeys].sort()) {
	// a literal that only names a subtree (a prefix handed to a helper) is not a message
	const isSubtree = [...english.keys()].some((existing) => existing.startsWith(`${key}.`));

	if (!english.has(key) && !isSubtree) {
		console.log(`missing in en: ${key}`);
		faults += 1;
	}
}

for (const prefix of [...prefixes].sort()) {
	const any = [...english.keys()].some((key) => under(key, prefix));

	if (!any) {
		console.log(`no keys under built prefix: ${prefix}`);
	}
}

const vietnamese = locales.get('vi')!;

for (const key of english.keys()) {
	if (!vietnamese.has(key) && (!prune || isUsed(key))) {
		console.log(`missing in vi: ${key}`);
		faults += 1;
	}
}

for (const key of vietnamese.keys()) {
	if (!english.has(key) && (!prune || isUsed(key))) {
		console.log(`only in vi: ${key}`);
		faults += 1;
	}
}

if (prune) {
	for (const locale of LOCALES) {
		const flat = locales.get(locale)!;
		const kept = [...flat.entries()].filter(([key]) => isUsed(key));
		const tree = unflatten(kept);

		for (const dir of LANG_DIRS) {
			// each file keeps the namespaces it held
			const own = (await Bun.file(join(dir, `${locale}.json`)).json()) as Tree;
			const out: Tree = {};

			for (const namespace of Object.keys(own)) {
				out[namespace] = tree[namespace] ?? {};
			}

			const text = JSON.stringify(out, null, '\t') + '\n';

			await Bun.write(join(dir, `${locale}.json`), text.replace(/\n/g, '\r\n'));
		}

		console.log(`${locale}: kept ${kept.length} of ${flat.size} keys`);
	}
}

process.exit(faults > 0 ? 1 : 0);
