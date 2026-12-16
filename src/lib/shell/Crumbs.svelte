<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import Icon from '../components/Icon.svelte';
	import { t } from '../i18n.svelte';
	import type { Crumb } from './nav';

	/**
	 * The breadcrumb band under the top bar. The last crumb is the current
	 * page and does not navigate; a crumb without an `href` has no page of
	 * its own and reads as neither a link nor the current page.
	 */
	let { crumbs }: { crumbs: Crumb[] } = $props();
</script>

<nav class="crumbs" aria-label={t('kit.shell.breadcrumbs')}>
	{#each crumbs as crumb, index (index)}
		{#if index > 0}
			<span class="sep" aria-hidden="true"><Icon name="arrowRight" size="0.625rem" /></span>
		{/if}
		{#if index === crumbs.length - 1}
			<span class="here" aria-current="page">{crumb.label}</span>
		{:else if !crumb.href}
			<span class="here plain">{crumb.label}</span>
		{:else}
			<a href={crumb.href}>{crumb.label}</a>
		{/if}
	{/each}
</nav>

<style lang="scss">
	.crumbs {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		background: var(--bg-panel);
		border-bottom: 0.1rem solid var(--border-nav);
		padding: 0 1.5rem;
		height: 2.625rem;
		font-size: 0.875rem;
		flex: none;
		min-width: 0;

		a:focus-visible {
			@include focus-ring;
		}
	}

	.sep {
		color: var(--text-disabled);
		display: inline-flex;
	}

	// the current page is the one crumb that does not navigate
	.here {
		color: var(--text-secondary);
		text-decoration: none;
	}

	// a segment with no page of its own: still part of the path, but there is
	// nowhere to go, so it must not look clickable and must not look current
	.here.plain {
		color: var(--text-disabled);
	}
</style>
