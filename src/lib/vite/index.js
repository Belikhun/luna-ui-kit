// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

// Plain ESM for Node, no dependencies: it runs inside an app's vite.config.ts,
// before anything is compiled.

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PACKAGE = '@belikhun/luna-ui-kit';
const FONT_DIRS = ['AlbulaPro', 'FontAwesome'];
const MARKER = '.kit-version';

// this file sits at <package>/dist/vite/index.js
const INSTALLED = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/**
 * The checkout named by LUNA_UI_KIT_DEV, or null. Its `dist/` is served in
 * place of the installed package, so `svelte-package --watch` there reaches
 * the app without a release.
 *
 * @returns {string | null}
 */
function devCheckout() {
	const dir = process.env.LUNA_UI_KIT_DEV;

	if (!dir) {
		return null;
	}

	return resolve(dir);
}

/**
 * @param {string} root
 * @returns {string}
 */
function packageVersion(root) {
	try {
		const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

		return String(pkg.version ?? '');
	} catch {
		return '';
	}
}

/**
 * Copy the kit's font directories into the app's static directory, unless the
 * copy there already carries this version.
 *
 * @param {string} kitRoot the package (or checkout) holding `dist/fonts`
 * @param {string} staticDir the app's static directory, absolute
 */
function syncFonts(kitRoot, staticDir) {
	const version = packageVersion(kitRoot);
	const fonts = join(kitRoot, 'dist', 'fonts');

	if (!existsSync(fonts)) {
		return;
	}

	for (const name of FONT_DIRS) {
		const target = join(staticDir, name);
		const marker = join(target, MARKER);

		// a development checkout changes without a version bump: always copy
		const current = existsSync(marker)
			? readFileSync(marker, 'utf8').trim()
			: null;

		if (current === version && version !== '' && kitRoot === INSTALLED) {
			continue;
		}

		rmSync(target, { recursive: true, force: true });
		mkdirSync(target, { recursive: true });
		cpSync(join(fonts, name), target, { recursive: true });
		writeFileSync(marker, `${version}\n`);
	}
}

/**
 * Aliases that send every specifier of the package to a checkout's `dist/`,
 * in the same shape as the package's export map. Plain aliases rather than a
 * resolve hook, because Vite's Sass importer only consults aliases.
 *
 * @param {string} dist
 * @returns {{ find: RegExp; replacement: string }[]}
 */
function devAliases(dist) {
	const name = PACKAGE.replace('/', '\\/');

	return [
		{ find: new RegExp(`^${name}$`), replacement: join(dist, 'index.js') },
		{ find: new RegExp(`^${name}\\/vite$`), replacement: join(dist, 'vite', 'index.js') },
		{
			find: new RegExp(`^${name}\\/((?:components|shell)\\/.+\\.svelte|(?:styles|fonts|lang)\\/.+)$`),
			replacement: `${dist}/$1`
		},
		{ find: new RegExp(`^${name}\\/(.+)$`), replacement: `${dist}/$1.js` }
	];
}

/**
 * Syncs the kit's fonts into the app's static directory and, when
 * LUNA_UI_KIT_DEV names a checkout, serves the kit from it.
 *
 * @param {{ staticDir?: string }} [options] `staticDir` is relative to the Vite root (default `static`)
 * @returns {import('vite').Plugin}
 */
export function lunaUiKit(options = {}) {
	const dev = devCheckout();
	let root = process.cwd();

	return {
		name: 'luna-ui-kit',
		enforce: 'pre',

		config(config) {
			if (config.root) {
				root = resolve(config.root);
			}

			if (!dev) {
				return undefined;
			}

			return {
				resolve: {
					alias: devAliases(join(dev, 'dist')),
					dedupe: ['svelte']
				},
				optimizeDeps: {
					exclude: [PACKAGE]
				},
				server: {
					fs: {
						allow: [dev]
					}
				}
			};
		},

		buildStart() {
			const staticDir = options.staticDir ?? 'static';
			const target = isAbsolute(staticDir)
				? staticDir
				: join(root, staticDir);

			syncFonts(dev ?? INSTALLED, target);
		}
	};
}
