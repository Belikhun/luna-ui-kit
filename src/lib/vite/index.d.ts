// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import type { Plugin } from 'vite';

/** Options of `lunaUiKit()`. */
export interface LunaUiKitOptions {
	/** The app's static directory, relative to the Vite root; `static` by default */
	staticDir?: string;
}

/**
 * Syncs the kit's fonts into the app's static directory and, when
 * LUNA_UI_KIT_DEV names a checkout, serves the kit from it.
 */
export function lunaUiKit(options?: LunaUiKitOptions): Plugin;
