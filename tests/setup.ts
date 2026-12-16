// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

/**
 * Preloaded by `bun test` (bunfig.toml): a happy-dom window, and a Bun plugin
 * that compiles `.svelte` components and `.svelte.ts` rune modules with the
 * Svelte compiler. Run with `--conditions browser`, or Svelte resolves its
 * server build and `mount` throws.
 */

import { GlobalRegistrator } from '@happy-dom/global-registrator';
import { afterEach } from 'bun:test';
import { plugin } from 'bun';
import { compile, compileModule, preprocess } from 'svelte/compiler';
import { resolve } from 'node:path';

GlobalRegistrator.register({ url: 'http://localhost/' });

const ROOT = resolve(import.meta.dir, '..');

plugin({
	name: 'svelte',

	setup(build) {
		const transpiler = new Bun.Transpiler({ loader: 'ts', trimUnusedImports: false });

		build.onResolve({ filter: /^\$lib(\/.*)?$/ }, (args) => {
			const rest = args.path.slice('$lib'.length);

			return { path: resolve(ROOT, 'src/lib', rest ? `.${rest}` : 'index.ts') };
		});

		build.onResolve({ filter: /^\$showcase(\/.*)?$/ }, (args) => ({
			path: resolve(ROOT, 'src/showcase', `.${args.path.slice('$showcase'.length)}`)
		}));

		build.onLoad({ filter: /\.svelte$/ }, async (args) => {
			const source = await Bun.file(args.path).text();
			// happy-dom draws nothing, so styles are dropped before SCSS is ever parsed;
			// Svelte strips TypeScript itself, in scripts and in markup alike
			const processed = await preprocess(source, {
				style: () => ({ code: '' })
			}, { filename: args.path });
			const output = compile(processed.code, {
				filename: args.path,
				generate: 'client',
				css: 'injected',
				runes: true,
				dev: false
			});

			return { contents: output.js.code, loader: 'js' };
		});

		build.onLoad({ filter: /\.svelte\.ts$/ }, async (args) => {
			const source = await Bun.file(args.path).text();
			const output = compileModule(transpiler.transformSync(source), {
				filename: args.path,
				generate: 'client',
				dev: false
			});

			return { contents: output.js.code, loader: 'js' };
		});
	}
});

// after every test in every file, so no file inherits another's leftovers
const { cleanup } = await import('./unit/helpers');

afterEach(cleanup);
