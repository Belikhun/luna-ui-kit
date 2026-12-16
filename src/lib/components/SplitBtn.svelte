<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { tooltip } from '../tooltip.svelte';
	import { t } from '../i18n.svelte';
	import Btn from './Btn.svelte';
	import ButtonGroup from './ButtonGroup.svelte';
	import ContextMenu from './ContextMenu.svelte';
	import TriangleBackground from './TriangleBackground.svelte';
	import type { ContextMenuItem } from './contextmenu';

	/**
	 * Split button: the left half runs the usual action, the caret on the
	 * right opens the alternatives ("Create": create, or from a template, or
	 * import). Use it where one verb is the obvious one and the others are
	 * variants of it; a plain Dropdown would hide the common case behind a
	 * click. Both halves wear `Btn`'s faces; a primary one carries a single
	 * triangle field across the whole pill.
	 */
	let {
		label,
		icon,
		menu,
		primary = false,
		disabled = false,
		loading = $bindable(false),
		title,
		onclick
	}: {
		label: string;
		icon?: string;
		/** the alternatives, shown under the caret */
		menu: ContextMenuItem[];
		primary?: boolean;
		disabled?: boolean;
		loading?: boolean;
		/** the reason a disabled button gives, through the kit tooltip */
		title?: string;
		/** the usual action; the left half */
		onclick: (event: MouseEvent) => unknown;
	} = $props();

	let open = $state(false);
	let anchor: HTMLElement | undefined = $state();
	let panel: ContextMenu | undefined = $state();

	const variant = $derived(primary ? 'primary' : 'normal');

	async function toggle(event: MouseEvent): Promise<void> {
		event.stopPropagation();

		if (open || panel?.isOpen()) {
			panel?.close();
			open = false;

			return;
		}

		if (!anchor) {
			return;
		}

		open = true;

		// the menu lines up with the whole pill, not just the caret
		await panel?.openAtElement(anchor, 'bottom', 4);
	}
</script>

<!-- the pointerdown only keeps the press from reaching the menu's outside-click check -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<span
	class="split"
	class:primary
	class:tri-host={primary && !disabled}
	class:disabled
	bind:this={anchor}
	use:tooltip={{ content: title ?? '' }}
	onpointerdown={(event) => event.stopPropagation()}
>
	<!-- the clipped face; the menu stays outside it, or the isolation would trap it under its neighbours -->
	<span class="face">
		{#if primary}
			<TriangleBackground count={3} style="border" hoverable scale={1.6} speed={16} />
		{/if}
		<ButtonGroup>
			<Btn {variant} triangles={false} {icon} {disabled} bind:loading {onclick}>{label}</Btn>
			<Btn
				{variant}
				triangles={false}
				icon="caretDown"
				pressed={open}
				disabled={disabled || loading}
				label={t('kit.splitBtn.moreOptions', { label })}
				onclick={toggle}
			/>
		</ButtonGroup>
	</span>
	<ContextMenu bind:this={panel} items={menu} onclose={() => (open = false)} />
</span>

<style lang="scss">
	.split {
		position: relative;
		display: inline-flex;
		border-radius: var(--radius-button);

		// the caret half is a narrow tab, and does not shrink on its own when pressed
		:global(.btn-group > .btn:last-child) {
			padding-left: 0.5rem;
			padding-right: 0.625rem;
			transform: none;
		}

		.face {
			position: relative;
			display: inline-flex;
			border-radius: inherit;
		}

		&.primary {
			.face {
				overflow: hidden;
				isolation: isolate;
			}


			// the field behind both halves shows through them
			:global(.btn) {
				background-color: transparent;
			}

			:global(.btn:not(:disabled):hover) {
				filter: none;
				background-color: color-mix(in srgb, var(--primary-text) 10%, transparent);
			}

			:global(.btn-group) {
				position: relative;
				z-index: 1;
			}

			// the gap between the halves shows the shared field, not the page,
			// so the seam is painted into it in the ink of the label
			:global(.btn-group > .btn:last-child) {
				box-shadow: calc(-1 * var(--seam)) 0 0 var(--primary-text);
			}
		}

		&.primary.disabled {
			filter: brightness(0.6);

			:global(.btn:disabled) {
				filter: none;
			}
		}
	}
</style>
