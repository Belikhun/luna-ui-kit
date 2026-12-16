// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	compilerOptions: {
		runes: true
	},
	kit: {
		// the showcase is a static site: GitHub Pages serves it under /luna-ui-kit
		adapter: adapter({
			pages: 'build',
			assets: 'build',
			fallback: undefined
		}),
		paths: {
			base: process.env.BASE_PATH ?? ''
		},
		prerender: {
			entries: ['*']
		},
		alias: {
			$showcase: 'src/showcase'
		}
	}
};

export default config;
