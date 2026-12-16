// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { resolve } from 'node:path';

/** every `<style lang="scss">` block gets the shared partial for free, as in the consoles */
const STYLE_ROOT = resolve(import.meta.dirname, 'src/lib/styles');

export default defineConfig({
	plugins: [sveltekit()],

	css: {
		preprocessorOptions: {
			scss: {
				loadPaths: [STYLE_ROOT],
				additionalData: '@use \'shared\' as *;\n'
			}
		}
	},

	server: {
		...(process.env.KIT_DEV_HOSTS
			? { allowedHosts: process.env.KIT_DEV_HOSTS.split(',').map((host) => host.trim()) }
			: {})
	}
});
