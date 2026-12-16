<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { tick, untrack, type Snippet } from 'svelte';
	import { t } from '../i18n.svelte';
	import Icon from './Icon.svelte';
	import ScrollableContainer from './ScrollableContainer.svelte';
	import { dismissFloating } from './contextmenu';

	let {
		title,
		open = $bindable(),
		wide = false,
		dismissable = true,
		children,
		footer
	}: {
		title: string;
		open: boolean;
		wide?: boolean;
		/**
		 * Whether Escape, the backdrop and the close button dismiss the dialog.
		 *
		 * False while the dialog owns work a stray click must not abandon - an
		 * upload in flight, a step whose answer the caller is about to act on.
		 * The caller then provides its own way out.
		 */
		dismissable?: boolean;
		children: Snippet;
		footer?: Snippet;
	} = $props();

	let dialog: HTMLDivElement | undefined = $state();

	// where focus was when the dialog opened, so it goes back there on close
	let opener: HTMLElement | null = null;

	const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

	// the first control of the body takes focus on open; the dialog itself when the body has none
	const FIRST_IN_BODY = FOCUSABLE.split(', ').map((selector) => `.bd ${selector}`).join(', ');

	// a menu or an info card left open on the page must not stay there under the backdrop
	$effect(() => {
		if (open) {
			untrack(dismissFloating);
		}
	});

	// focus moves into the dialog when it opens and back to its opener when it closes
	$effect(() => {
		if (open) {
			untrack(() => {
				opener = document.activeElement instanceof HTMLElement
					? document.activeElement
					: null;

				void tick().then(() => {
					const first = dialog?.querySelector<HTMLElement>(FIRST_IN_BODY);

					(first ?? dialog)?.focus();
				});
			});

			return;
		}

		untrack(() => {
			if (opener?.isConnected) {
				opener.focus();
			}

			opener = null;
		});
	});

	/** Tab and Shift+Tab cycle inside the dialog rather than leaving it for the page under the backdrop. */
	function trapFocus(event: KeyboardEvent): void {
		if (event.key !== 'Tab' || !dialog) {
			return;
		}

		const items = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)];
		const first = items[0];
		const last = items[items.length - 1];

		if (!first || !last) {
			event.preventDefault();
			dialog.focus();

			return;
		}

		if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault();
			first.focus();
		}
	}

	function onKeydown(event: KeyboardEvent): void {
		// a child control (an open Select list) may have claimed this Escape
		if (event.key === 'Escape' && !event.defaultPrevented && dismissable) {
			open = false;
		}
	}

	/** Only a click on the backdrop itself dismisses; not one inside the dialog. */
	function onOverlayClick(event: MouseEvent): void {
		if (event.target === event.currentTarget && dismissable) {
			open = false;
		}
	}
</script>

<svelte:window onkeydown={onKeydown} />

{#if open}
	<div class="overlay" onclick={onOverlayClick} role="presentation">
		<div class="modal" class:wide role="dialog" aria-modal="true" aria-label={title} tabindex="-1" bind:this={dialog} onkeydown={trapFocus}>
			<div class="hd">
				<h2>{title}</h2>
				{#if dismissable}
					<button type="button" class="x" onclick={() => (open = false)} aria-label={t('kit.common.close')}>
						<Icon name="close" size="0.875rem" />
					</button>
				{/if}
			</div>
			<ScrollableContainer class="modal-body">
				<div class="bd">{@render children()}</div>
			</ScrollableContainer>
			{#if footer}
				<div class="ft">{@render footer()}</div>
			{/if}
		</div>
	</div>
{/if}

<style lang="scss">
	.overlay {
		position: fixed;
		inset: 0;
		background: rgba(4, 9, 16, 0.7);
		z-index: var(--z-modal);
		display: flex;
		align-items: flex-start;
		justify-content: center;
		padding-top: 10vh;
	}
	.modal {
		outline: none;
		background: var(--bg-panel);
		border: 0.1rem solid var(--border-divider);
		border-radius: var(--radius-container);
		width: min(36.25rem, 92vw);
		max-height: 76vh;
		display: flex;
		flex-direction: column;
		box-shadow: var(--shadow-dropdown);
		animation: fadein 0.12s ease-out;
	}
	.modal.wide {
		width: min(53.75rem, 94vw);
	}

	.hd {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 0.875rem 1.25rem;
		border-bottom: 0.1rem solid var(--border-divider);
	}

	.modal > :global(.modal-body) {
		flex: 1 1 auto;
		min-height: 0;
	}

	.bd {
		padding: 1rem 1.25rem;

		// Flash is built for the page-top flashbar, so it carries a trailing
		// margin and no leading one. Mid-body that reads as the warning being
		// glued to the line above it and floating away from the line below;
		// the direct-child selector leaves a Flash nested in some other
		// component's own layout alone
		> :global(.flash) {
			margin-top: 0.75rem;
		}

		// the body's padding is the whole gap at either edge: a child's own
		// margin must not add to it. These come after the rule above on
		// purpose; equal specificity, so source order is what lets a leading
		// Flash still sit flush against the header
		> :global(:first-child) {
			margin-top: 0;
		}

		> :global(:last-child) {
			margin-bottom: 0;
		}
	}

	.ft {
		padding: 0.75rem 1.25rem;
		border-top: 0.1rem solid var(--border-divider);
		display: flex;
		justify-content: flex-end;
		gap: 0.5rem;
	}

	.x {
		@include bare-button;

		color: var(--text-secondary);
		padding: 0.25rem;

		&:hover {
			color: var(--text-heading);
		}
	}
</style>
