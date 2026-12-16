// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import type { Component } from 'svelte';
import { restoreLanguage } from './i18n.svelte';

/**
 * Settings an app hands the kit once, before its first render: where the kit
 * keeps what it remembers in the browser, and the app's name for page titles.
 */

/** A component drawing a named brand mark, sized like an icon. */
export type BrandIconComponent = Component<{ name?: string; size?: string }>;

/** What `configureKit` accepts. */
export interface KitOptions {
	/**
	 * Prefix of every browser storage key the kit writes: table layouts go
	 * under `<prefix>.table.<id>`, the language under `<prefix>:lang`.
	 */
	storagePrefix: string;
	/** The app's name, put after a wizard's step in the document title */
	appTitle?: string;
	/** Draws `brand` marks in menus; menus show no mark without one */
	brandIcon?: BrandIconComponent | null;
}

/** The settings in effect. */
export interface KitConfig {
	storagePrefix: string;
	appTitle: string;
	brandIcon: BrandIconComponent | null;
}

let current: KitConfig = {
	storagePrefix: 'kit',
	appTitle: '',
	brandIcon: null
};

/**
 * Configure the kit. In the browser this also restores the language saved
 * under the new prefix, so call it before anything renders.
 *
 * @param options the app's settings; fields left out keep their defaults
 */
export function configureKit(options: KitOptions): void {
	current = {
		storagePrefix: options.storagePrefix,
		appTitle: options.appTitle ?? current.appTitle,
		brandIcon: options.brandIcon === undefined
			? current.brandIcon
			: options.brandIcon
	};

	restoreLanguage();
}

/** The settings in effect: the defaults until `configureKit` runs. */
export function kitConfig(): KitConfig {
	return current;
}
