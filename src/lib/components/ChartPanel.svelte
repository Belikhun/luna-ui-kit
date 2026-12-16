<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import type { Snippet } from 'svelte';

	import { t } from '../i18n.svelte';

	import Btn from './Btn.svelte';
	import Flash from './Flash.svelte';
	import Icon from './Icon.svelte';
	import Panel from './Panel.svelte';
	import ScrollableContainer from './ScrollableContainer.svelte';
	import Spinner from './Spinner.svelte';
	import type { PopoverDetail } from './statusbadge';

	/**
	 * A `Panel` holding one chart, with the states every chart has drawn at the
	 * chart's own height so nothing jumps: loading, nothing in the range (why,
	 * and what makes data appear), failed (a `Flash` with Retry), and denied (the
	 * action the account lacks; nothing is fetched). A reload keeps the previous
	 * drawing at reduced opacity rather than flashing a spinner: once the panel
	 * has settled (a chart or the empty state), a later `loading` keeps that view
	 * on screen, dimmed, so an interval refresh never blanks it (GUIDELINES, R5).
	 *
	 * The title row carries the headline figure, the panel's own toggles
	 * (`actions`), a button to the view behind the chart (`href`), and, with
	 * a `table` snippet, a switch to the same data as a table.
	 */
	let {
		title,
		description,
		info,
		headline,
		href,
		hrefLabel,
		hrefIcon = 'arrowRight',
		status = 'ready',
		emptyTitle,
		emptyText,
		error,
		onretry,
		deniedAction,
		deniedScope = 'instance',
		stale = false,
		height = 10,
		footer,
		guide,
		actions,
		table,
		children
	}: {
		title: string;
		/** A quiet line under the title: the span a small chart covers ("last hour") */
		description?: string;
		/** How the figure is measured, behind the title's dashed underline */
		info?: PopoverDetail;
		/** The figure beside the title: the latest value, the range's total */
		headline?: string;
		/** The view behind the chart ("View requests") */
		href?: string;
		hrefLabel?: string;
		/** The button's icon; `arrowUpRightFromSquare` when the view is another screen */
		hrefIcon?: string;
		status?: 'ready' | 'loading' | 'empty' | 'error' | 'denied';
		/** The empty state's first line: why there is nothing */
		emptyTitle?: string;
		/** Its second line: what makes data appear; under a denial, what the action guards */
		emptyText?: string;
		/** What went wrong, for the error state */
		error?: string;
		onretry?: () => void;
		/** The IAM action the account lacks, for the denied state */
		deniedAction?: string;
		/** Whether that action is checked against the item on screen (`instance`) or app-wide (`console`) */
		deniedScope?: 'instance' | 'console';
		/** A reload is under way; the drawing stays and dims */
		stale?: boolean;
		/** The body's height in rem while it has no chart, matching the chart's */
		height?: number;
		/** A quiet line under the chart: "Measured 82% of this range" */
		footer?: string | Snippet;
		/** `data-guide` area name, for a guided tour's spotlight */
		guide?: string;
		actions?: Snippet;
		table?: Snippet;
		children: Snippet;
	} = $props();

	let view: 'chart' | 'table' = $state('chart');

	// The last settled view. A `loading` after it shows that view dimmed instead of
	// the placeholder; only a first load, an error or a denial clears it.
	let settled: 'ready' | 'empty' | null = $state(null);

	$effect.pre(() => {
		if (status === 'ready' || status === 'empty') {
			settled = status;
		} else if (status === 'error' || status === 'denied') {
			settled = null;
		}
	});

	const shown = $derived(status === 'loading' && settled !== null ? settled : status);
	const dimmed = $derived(stale || (status === 'loading' && settled === 'ready'));

	// screens pass the headline only while ready; a reload keeps the last one
	let heldHeadline: string | undefined = $state(undefined);

	$effect.pre(() => {
		if (status !== 'loading') {
			heldHeadline = headline;
		}
	});

	const shownHeadline = $derived(status === 'loading' && settled !== null ? headline ?? heldHeadline : headline);

	const deniedParts = $derived(
		(deniedScope === 'console'
			? t('kit.chart.deniedConsole', { action: '\u0000' })
			: t('kit.chart.denied', { action: '\u0000' })
		).split('\u0000')
	);
</script>

<div class="chart-panel" data-guide={guide} aria-busy={status === 'loading' || stale}>
	<Panel {title} {info} {description} fill>
		{#snippet actions()}
			{#if shownHeadline && shown === 'ready'}
				<span class="headline">{shownHeadline}</span>
			{/if}
			{#if panelActions && shown === 'ready'}
				{@render panelActions()}
			{/if}
			{#if table && shown === 'ready'}
				<Btn
					variant="icon"
					icon={view === 'chart' ? 'table' : 'chartLine'}
					title={view === 'chart' ? t('kit.chart.showTable') : t('kit.chart.showChart')}
					onclick={() => (view = view === 'chart' ? 'table' : 'chart')}
				/>
			{/if}
			{#if href && shown !== 'denied'}
				<Btn icon={hrefIcon} {href}>{hrefLabel ?? t('kit.chart.view')}</Btn>
			{/if}
		{/snippet}

		{#if shown === 'loading'}
			<div class="placeholder" style:height="{height}rem">
				<Spinner size="1.25rem" />
				<span>{t('kit.chart.loading')}</span>
			</div>
		{:else if shown === 'error'}
			<div class="placeholder error" style:height="{height}rem">
				<Flash kind="error">{error ?? t('kit.chart.failed')}</Flash>
				{#if onretry}
					<Btn icon="arrowRotateRight" onclick={onretry}>{t('kit.chart.retry')}</Btn>
				{/if}
			</div>
		{:else if shown === 'empty'}
			<div class="placeholder" style:height="{height}rem">
				<span class="glyph"><Icon name="chartLine" /></span>
				<span class="why">{emptyTitle ?? t('kit.chart.noSamples')}</span>
				{#if emptyText}
					<span class="how">{emptyText}</span>
				{/if}
			</div>
		{:else if shown === 'denied'}
			<div class="placeholder" style:height="{height}rem">
				<span class="glyph"><Icon name="lock" /></span>
				<span class="why">{deniedParts[0]}<code>{deniedAction ?? ''}</code>{deniedParts[1] ?? ''}</span>
				{#if emptyText}
					<span class="how">{emptyText}</span>
				{/if}
			</div>
		{:else}
			<div class="body" class:stale={dimmed}>
				{#if view === 'table' && table}
					<ScrollableContainer class="table-view">{@render table()}</ScrollableContainer>
				{:else}
					{@render children()}
				{/if}
			</div>
			{#if typeof footer === 'function'}
				<p class="footer">{@render footer()}</p>
			{:else if footer}
				<p class="footer">{footer}</p>
			{/if}
		{/if}
	</Panel>
</div>

<!-- the caller's `actions` snippet, renamed so the Panel's own slot can wrap it -->
{#snippet panelActions()}
	{#if actions}
		{@render actions()}
	{/if}
{/snippet}

<style lang="scss">
	// a grid row stretches the cell, and the panel fills it, so two charts side by
	// side stay level when only one of them has a legend
	.chart-panel {
		min-width: 0;
	}

	.headline {
		font-size: 1rem;
		font-weight: 700;
		color: var(--text-heading);
	}

	.placeholder {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.375rem;
		padding: 0 1rem;
		font-size: 0.8125rem;
		color: var(--text-secondary);
		text-align: center;

		.glyph {
			font-size: 1.25rem;
			color: var(--text-disabled);
		}

		.why {
			color: var(--text);
		}

		.how {
			max-width: 28rem;
		}

		code {
			font-family: var(--font-mono);
			font-size: 0.75rem;
			padding: 0 0.25rem;
			border-radius: 0.25rem;
			background: var(--bg-hover);
		}

		&.error {
			align-items: stretch;
			gap: 0.75rem;

			:global(.btn) {
				align-self: center;
			}
		}
	}

	.body {
		min-width: 0;
		transition: opacity 0.15s ease;

		&.stale {
			opacity: 0.5;
		}
	}

	.body > :global(.table-view) {
		max-height: 20rem;
	}

	.footer {
		margin: 0.5rem 0 0;
		font-size: 0.75rem;
		color: var(--text-secondary);
	}
</style>
