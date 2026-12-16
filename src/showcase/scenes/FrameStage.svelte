<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { activeItem, buildCrumbs, ConsoleShell, Panel, type NavSection } from '$lib';
	import type { ShellState } from './shell.scene';

	/**
	 * The whole console frame, shrunk into the field: top bar, breadcrumbs, the
	 * side menu that remembers its state, the scrolling page and the status bar.
	 */
	let { state = $bindable() }: { state: ShellState } = $props();

	const nav: NavSection[] = [
		{
			title: 'Build',
			items: [
				{ label: 'Projects', href: '#projects', icon: 'folder' },
				{ label: 'Releases', href: '#releases', icon: 'tag' }
			]
		},
		{
			title: 'Run',
			items: [{ label: 'Apps', href: '/apps', icon: 'cube' }]
		}
	];

	const active = $derived(activeItem(nav, state.path));
	const crumbs = $derived(
		buildCrumbs({
			pathname: state.path,
			routeId: '/apps/[app]/settings',
			root: { label: 'Console', href: '#' },
			pageRoutes: new Set(['/apps', '/apps/[app]', '/apps/[app]/settings']),
			segmentLabels: { settings: 'Settings' }
		})
	);
</script>

<div class="frame-box" data-part="frame">
	<ConsoleShell {nav} {active} {crumbs} navTitle="Console" homeHref="#">
		{#snippet brand()}
			<b class="brand">console</b>
		{/snippet}
		{#snippet status()}
			<span>Ready</span>
		{/snippet}
		{#each ['Overview', 'Settings', 'History'] as title (title)}
			<Panel {title}>
				<p>The page scrolls inside the frame, under the top bar and over the status bar.</p>
			</Panel>
		{/each}
	</ConsoleShell>
</div>

<style lang="scss">
	// the frame fills the window in a console; here it is a box of its own
	.frame-box {
		height: 30rem;
		overflow: hidden;
		border: var(--hairline) solid var(--border-nav);
		border-radius: var(--radius-container);

		:global(.app) {
			height: 100%;
		}
	}

	.brand {
		padding: 0 1rem;
		color: var(--text-heading);
	}
</style>
