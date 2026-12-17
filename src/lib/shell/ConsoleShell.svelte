<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import type { Snippet } from 'svelte';
	import Flashbar from '../components/Flashbar.svelte';
	import ScrollableContainer from '../components/ScrollableContainer.svelte';
	import TooltipHost from '../components/TooltipHost.svelte';
	import { kitConfig } from '../config';
	import Crumbs from './Crumbs.svelte';
	import SideNav from './SideNav.svelte';
	import type { Crumb, NavItem, NavSection } from './nav';

	/**
	 * A console's frame: the top bar, the breadcrumb band, the side menu, the
	 * content area with the Flashbar first, a status bar, and room for a
	 * drawer under the content and a panel docked beside it. The app fills
	 * the snippets and keeps its own logic (who may see which link, the
	 * account menu, the vitals).
	 *
	 * It publishes the CSS variables screens read: `--nav-w`, `--content-top`,
	 * `--statusbar-h`, `--shell-h` (the drawer), `--agent-w` (the docked
	 * panel) and `--content-gutter`.
	 */
	let {
		nav,
		active,
		crumbs,
		navTitle,
		homeHref = '/',
		navCollapsed = $bindable(),
		persistNav = true,
		workbench = false,
		asideWidth = 0,
		drawerHeight = 0,
		navAttrs,
		contentAttrs,
		brand,
		search,
		region,
		status,
		statusEnd,
		drawer,
		aside,
		overlays,
		children
	}: {
		nav: NavSection[];
		/** The item the current page belongs to (`activeItem`) */
		active: NavItem | null;
		crumbs: Crumb[];
		navTitle: string;
		homeHref?: string;
		/** Bind to drive the menu from outside; a value given wins over the remembered one */
		navCollapsed?: boolean;
		/** Remember the menu's state in this browser, under `<storagePrefix>.nav.collapsed` */
		persistNav?: boolean;
		/** A workspace screen: the content runs to the side and bottom edges */
		workbench?: boolean;
		/** Width in px of the panel docked beside the content */
		asideWidth?: number;
		/** Height in px of the drawer under the content */
		drawerHeight?: number;
		navAttrs?: Record<string, string>;
		contentAttrs?: Record<string, string>;
		/** The top bar's left end: the app's mark and name */
		brand?: Snippet;
		/** The top bar's middle: a search box */
		search?: Snippet;
		/** The top bar's right end */
		region?: Snippet;
		/** The status bar's left end */
		status?: Snippet;
		/** The status bar's right end */
		statusEnd?: Snippet;
		/** Under the content, inside the page column */
		drawer?: Snippet;
		/** Beside everything under the top bar */
		aside?: Snippet;
		/** Floating layers: spotlights, dialogs owned by the frame */
		overlays?: Snippet;
		children?: Snippet;
	} = $props();

	function storageKey(): string {
		return `${kitConfig().storagePrefix}.nav.collapsed`;
	}

	function savedCollapsed(): boolean {
		if (!persistNav || typeof localStorage === 'undefined') {
			return false;
		}

		try {
			return localStorage.getItem(storageKey()) === '1';
		} catch {
			return false;
		}
	}

	if (navCollapsed === undefined) {
		navCollapsed = savedCollapsed();
	}

	$effect(() => {
		const value = navCollapsed ?? false;

		if (!persistNav || typeof localStorage === 'undefined') {
			return;
		}

		try {
			localStorage.setItem(storageKey(), value ? '1' : '0');
		} catch {
			// storage blocked: the menu simply is not remembered
		}
	});
</script>

<div
	class="app"
	data-kit-shell
	class:nav-collapsed={navCollapsed}
	style:--shell-h="{drawerHeight}px"
	style:--agent-w="{asideWidth}px"
>
	<header class="topnav">
		{@render brand?.()}
		{@render search?.()}
		<div class="region">
			{@render region?.()}
		</div>
	</header>

	<div class="body">
		<div class="column">
			<Crumbs {crumbs} />

			<div class="mid">
				<SideNav sections={nav} {active} title={navTitle} {homeHref} bind:collapsed={() => navCollapsed ?? false, (value) => (navCollapsed = value)} attrs={navAttrs} />

				<!-- a workbench fills the area and scrolls inside itself; every other
				     screen scrolls in the page's ScrollableContainer (GUIDELINES, G1) -->
				<main class="content" class:workbench {...contentAttrs}>
					{#if workbench}
						<Flashbar />
						{@render children?.()}
					{:else}
						<ScrollableContainer class="page">
							<div class="page-body">
								<Flashbar />
								{@render children?.()}
							</div>
						</ScrollableContainer>
					{/if}
				</main>
			</div>

			{@render drawer?.()}
		</div>

		{@render aside?.()}
	</div>

	<footer class="statusbar">
		{@render status?.()}
		<span class="spacer"></span>
		{@render statusEnd?.()}
	</footer>

	<TooltipHost />
	{@render overlays?.()}
</div>

<style lang="scss">
	.app {
		display: flex;
		flex-direction: column;
		height: 100vh;
		overflow: hidden;
		--nav-w: 17.5rem;
		--content-top: 4.5rem;
		--statusbar-h: 1.75rem;

		// the split panel and the drawer read --nav-w, so it follows the side menu
		&.nav-collapsed {
			--nav-w: 3rem;
		}
	}

	// the top bar and the breadcrumb band are each closed by a chrome rule, so
	// they stack as two separate bands
	.topnav {
		display: flex;
		align-items: center;
		gap: 1.5rem;
		background: var(--bg-nav);
		border-bottom: 0.1rem solid var(--border-nav);
		padding: 0 1rem;
		height: 3rem;
		flex: none;
	}

	// pinned to the window edge: a search box only grows to its max-width, so
	// without the auto margin the region would float in the middle of the bar
	.region {
		margin-left: auto;
		display: inline-flex;
		align-items: center;
		gap: 0.75rem;
		flex: 0 1 auto;
		min-width: 0;
		color: var(--text-secondary);
		font-size: 0.75rem;
	}

	// a docked panel sits beside everything under the top bar, crumbs
	// included, so the page column narrows instead of being covered
	.body {
		display: flex;
		flex: 1;
		min-height: 0;
	}

	.column {
		display: flex;
		flex-direction: column;
		flex: 1;
		min-width: 0;
		min-height: 0;
	}

	.mid {
		display: flex;
		flex: 1;
		min-height: 0;
	}

	.content {
		// the side gutter, published so a workbench screen can reach the edges
		--content-gutter: 1.5rem;

		display: flex;
		flex: 1;
		flex-direction: column;
		overflow: hidden;
		min-width: 0;

		> :global(.page) {
			flex: 1;
		}

		&.workbench {
			padding: 1.25rem var(--content-gutter) 0;
			padding-right: calc(var(--content-gutter) + var(--split-right, 0rem));
		}
	}

	// the page's padding; the bottom is room to scroll past the last row, and the
	// split drawers inset it instead of covering it
	.page-body {
		padding: 1.25rem var(--content-gutter) 2.5rem;
		padding-bottom: calc(2.5rem + var(--split-bottom, 0rem));
		padding-right: calc(var(--content-gutter) + var(--split-right, 0rem));
	}

	.statusbar {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		background: var(--bg-nav);
		border-top: 0.1rem solid #000;
		padding: 0 0.5rem;
		height: 1.75rem;
		flex: none;
		font-size: 0.75rem;
	}

	.spacer {
		flex: 1;
	}
</style>
