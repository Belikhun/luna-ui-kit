<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import type { Snippet } from 'svelte';

	import { t } from '../i18n.svelte';

	import InfoPopover from './InfoPopover.svelte';

	/** Page header: `Title (count) Info` + right-aligned action bar. */
	let {
		title,
		count,
		info,
		description,
		extra,
		actions
	}: {
		title: string;
		count?: string | number;
		/** the "Info" link, opening this text in a popover; without it the header has no Info link */
		info?: string;
		/** a snippet when the line holds markup (a clickable date) */
		description?: string | Snippet;
		extra?: Snippet;
		actions?: Snippet;
	} = $props();
</script>

<div class="ph">
	<div class="left">
		<h1>
			<span class="title">{title}</span>
			{#if count !== undefined}<span class="counter">({count})</span>{/if}
			{#if info}
				<span class="info-pop"><InfoPopover detail={info} trigger="link">{t('kit.pageHeader.info')}</InfoPopover></span>
			{/if}
			{#if extra}{@render extra()}{/if}
		</h1>
		{#if typeof description === 'function'}
			<p class="desc">{@render description()}</p>
		{:else if description}
			<p class="desc">{description}</p>
		{/if}
	</div>
	{#if actions}
		<div class="actions" data-guide="header.actions" data-guide-label={t('kit.pageHeader.actions')}>{@render actions()}</div>
	{/if}
</div>

<style lang="scss">
	.ph {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 1rem;
		margin-bottom: 1rem;
	}

	// the title column is the one that gives: a long description wraps rather
	// than squeezing the action bar until its buttons drop onto a second line.
	// The basis is its floor: once the action bar would push it narrower than
	// that, the bar wraps under the title instead of leaving a one-word-per-line
	// description beside it
	.left {
		flex: 1 1 16rem;
		min-width: 0;
	}

	// the title is the part that gives: a long one (an error group's URL) ends in an
	// ellipsis on one line, and the counter, Info link and badges stay beside it
	h1 {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		min-width: 0;

		> :global(*) {
			flex: none;
		}

		> .title {
			flex: 0 1 auto;
			@include ellipsis;
		}
	}

	.desc {
		margin: 0.25rem 0 0;
		color: var(--text-secondary);
		font-size: 0.875rem;
	}

	.actions {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 0.5rem;
		flex: none;
		// keeps the bar on the right when it has wrapped onto its own row, and
		// bounds it there so its own wrapping below can engage instead of the
		// last buttons running off the edge
		margin-left: auto;
		max-width: 100%;

		// a bar wider than its row wraps from the right rather than running out
		// past the left edge under the side nav (a detail page's header at 1280,
		// with its refresh stamp, is wider than the content column)
		flex-wrap: wrap;
	}
</style>
