<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { tooltip } from '../tooltip.svelte';
	import { untrack } from 'svelte';

	import Icon from './Icon.svelte';
	import ContextMenu from './ContextMenu.svelte';
	import DateTime from './DateTime.svelte';
	import { ACTIVE_REFRESH, PASSIVE_REFRESH, REFRESH_INTERVALS, formatLastUpdated, loadInterval, saveInterval, type RefreshReason } from './refresh';
	import { t } from '../i18n.svelte';

	/**
	 * Refresh control: "Last updated 3 minutes ago" beside a split button -
	 * the round segment refreshes now, the caret segment picks the auto-refresh
	 * interval (Off, 5 seconds … 15 minutes). The chosen interval is remembered
	 * per storage key, and the timer restarts whenever it changes.
	 *
	 * An interval tick calls `onrefresh({ passive: true })` and the button
	 * `onrefresh({ passive: false })`. A tick is skipped while the page is hidden
	 * or the previous refresh has not settled, so ticks never pile up.
	 */
	let {
		onrefresh,
		lastUpdated = null,
		loading = false,
		storageKey
	}: {
		/** Runs a refresh; `reason.passive` is true for an interval tick (GUIDELINES, R5) */
		onrefresh: (reason: RefreshReason) => void | Promise<void>;
		/** epoch ms of the last successful load */
		lastUpdated?: number | null;
		loading?: boolean;
		/** localStorage key for the remembered interval */
		storageKey?: string;
	} = $props();

	// the remembered interval is read once: the key identifies the screen, and
	// re-reading it would undo an interval the user just picked
	let intervalMs = $state(untrack(() => loadInterval(storageKey)));
	let menuOpen = $state(false);
	let caretEl: HTMLButtonElement | undefined = $state();
	let menu: ContextMenu | undefined = $state();

	// an interval tick in flight: the screen's `loading` stays off the button, so a
	// passive refresh neither spins nor disables anything
	let ticking = $state(false);
	const busy = $derived(loading && !ticking);

	const label = $derived(
		t(REFRESH_INTERVALS.find((interval) => interval.ms === intervalMs)?.label ?? 'kit.refresh.off')
	);

	// relative and live ("12 sec ago", "5 min ago"): the clock re-renders it
	// exactly when its text changes; the full date is one click away
	const stamp = $derived(formatLastUpdated(lastUpdated));

	$effect(() => {
		if (intervalMs <= 0) {
			return;
		}

		const id = setInterval(async () => {
			if (ticking || loading || document.hidden) {
				return;
			}

			ticking = true;

			try {
				await onrefresh(PASSIVE_REFRESH);
			} catch {
				// the screen reports its own failures; the next tick tries again
			} finally {
				ticking = false;
			}
		}, intervalMs);

		return () => clearInterval(id);
	});

	function pick(ms: number): void {
		intervalMs = ms;
		saveInterval(storageKey, ms);
	}

	async function toggleMenu(event: MouseEvent): Promise<void> {
		event.stopPropagation();

		if (menuOpen) {
			menu?.close();

			return;
		}

		menuOpen = true;

		await menu?.openAtElement(caretEl!, 'bottom', 4);
	}
</script>

<div class="rc">
	<span class="stamp">
		<span class="lbl">{t('kit.refresh.lastUpdated')}</span>
		<span class="when"><DateTime at={lastUpdated} text={stamp} empty={stamp} /></span>
	</span>
	<div class="split">
		<button
			type="button"
			class="seg now"
			use:tooltip={{ content: t('kit.refresh.refreshNow') }}
			aria-label={t('kit.refresh.refreshNow')}
			disabled={busy}
			onclick={() => void onrefresh(ACTIVE_REFRESH)}
		>
			<Icon name="sync" size="0.875rem" spin={busy} />
		</button>
		<button
			type="button"
			bind:this={caretEl}
			class="seg caret"
			class:open={menuOpen}
			use:tooltip={{ content: t('kit.refresh.autoRefresh', { label }) }}
			aria-label={t('kit.refresh.autoRefreshInterval')}
			onclick={toggleMenu}
		>
			<Icon name="caretDown" size="0.75rem" />
		</button>
	</div>
	<ContextMenu
		bind:this={menu}
		minWidth="11rem"
		onclose={() => (menuOpen = false)}
		items={REFRESH_INTERVALS.map((interval) => ({
			label: t(interval.label),
			icon: interval.ms === intervalMs ? 'check' : undefined,
			action: () => pick(interval.ms)
		}))}
	/>
</div>

<style lang="scss">
	.rc {
		display: inline-flex;
		align-items: center;
		gap: 0.75rem;
		min-width: 0;
		max-width: 100%;
	}

	.stamp {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		font-size: 0.75rem;
		line-height: 1.125rem;
		color: var(--text-secondary);
		white-space: nowrap;
		min-width: 0;

		// on a narrow window the long date would run off the bar's left edge:
		// it may wrap inside its column instead
		@include below($bp-medium) {
			white-space: normal;
			text-align: right;
			max-width: 11rem;
		}

		// fixed-width digits: a stamp that grows by a few pixels as the minute
		// turns must not wrap the whole header onto a second row
		.when {
			color: var(--text);
			font-variant-numeric: tabular-nums;
		}
	}

	.split {
		display: inline-flex;
		align-items: stretch;
		height: var(--control-h);
	}

	.seg {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border: var(--border-control) solid var(--link);
		background: transparent;
		color: var(--link);
		cursor: pointer;
	}
	.now {
		padding: 0 0.875rem;
		border-radius: var(--radius-button) 0 0 var(--radius-button);
		border-right: none;
	}
	.caret {
		padding: 0 0.5rem;
		border-radius: 0 var(--radius-button) var(--radius-button) 0;
		border-left: 0.1rem solid var(--link);
	}
	.seg:hover:not(:disabled),
	.caret.open {
		background: color-mix(in srgb, var(--link) 12%, transparent);
	}

	.seg:disabled {
		border-color: var(--text-disabled);
		color: var(--text-disabled);
		cursor: default;
	}
</style>
