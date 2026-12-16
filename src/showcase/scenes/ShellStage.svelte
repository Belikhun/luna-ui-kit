<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { activeItem, buildCrumbs, Crumbs, SideNav, type NavSection } from '$lib';
	import type { ShellState } from './shell.scene';

	let { state = $bindable() }: { state: ShellState } = $props();

	const sections: NavSection[] = [
		{
			title: 'Build',
			items: [
				{ label: 'Projects', href: '/projects', icon: 'folder' },
				{ label: 'Releases', href: '/releases', icon: 'tag' },
				{ label: 'Pipelines', href: '/pipelines', icon: 'codeBranch' }
			]
		},
		{
			title: 'Run',
			items: [
				{ label: 'Apps', href: '/apps', icon: 'cube' },
				{ label: 'Domains', href: '/domains', icon: 'globe' },
				{ label: 'Machines', href: '/machines', icon: 'server', soon: true }
			]
		}
	];

	/** Counts the presses, then folds or opens the menu. */
	function toggle(): void {
		state.toggles += 1;
		state.collapsed = !state.collapsed;
	}

	const active = $derived(activeItem(sections, state.path));
	const crumbs = $derived(
		buildCrumbs({
			pathname: state.path,
			routeId: '/apps/[app]/settings',
			root: { label: 'Console', href: '/' },
			pageRoutes: new Set(['/apps', '/apps/[app]', '/apps/[app]/settings']),
			segmentLabels: { settings: 'Settings' }
		})
	);
</script>

<div class="stage">
	<div class="frame" data-part="nav">
		<SideNav {sections} {active} title="Console" homeHref="/" bind:collapsed={state.collapsed} ontoggle={toggle} />
	</div>
	<div class="crumbs" data-part="crumbs">
		<Crumbs {crumbs} />
	</div>
</div>

<style lang="scss">
	.stage {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.frame {
		position: relative;
		display: flex;
		height: 24rem;
		width: fit-content;
		border: var(--hairline) solid var(--border-nav);
		border-radius: var(--radius-container);
		overflow: hidden;
	}
</style>
