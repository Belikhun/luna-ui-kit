<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import Icon from './Icon.svelte';
	import { hideTooltip, tooltip } from '../tooltip.svelte';
	import { shortcutLabel } from '../keys';
	import { kitConfig } from '../config';
	import Spinner from './Spinner.svelte';
	import {
		claimMenu,
		clampMenu,
		releaseMenu,
		tidyMenu,
		type ContextMenuItem,
		type MenuAnchor
	} from './contextmenu';

	/**
	 * Context menu: it fades in with a
	 * slight vertical scale, clamps itself into the viewport, supports headers,
	 * separators, nested submenus, and keeps a row spinning while an async
	 * action runs. Open it with openAt()/openAtElement() through bind:this.
	 */
	let {
		items,
		header,
		minWidth = '12rem',
		onclose
	}: {
		items: ContextMenuItem[];
		/** small title strip pinned to the top of the menu */
		header?: string;
		minWidth?: string;
		onclose?: () => void;
	} = $props();

	let mounted = $state(false);
	let shown = $state(false);
	let top = $state(0);
	let left = $state(0);
	let anchor: MenuAnchor = $state('topLeft');
	let view: HTMLDivElement | undefined = $state();
	let busy: string | null = $state(null);
	let opening = 0;
	let openSub: string | null = $state(null);
	let subShown = $state(false);
	let subTop = $state(0);
	let subLeft = $state(0);
	let subView: HTMLDivElement | undefined = $state();
	let subCloseTimer: ReturnType<typeof setTimeout> | undefined;
	let closeTimer: ReturnType<typeof setTimeout> | undefined;

	// where focus was when the menu opened; it goes back there when the menu
	// closes by the keyboard or by running an item, never on a click elsewhere
	let returnFocus: HTMLElement | null = null;

	const SUBMENU_CLOSE_DELAY_MS = 260;
	const CLOSE_ANIM_MS = 150;

	/** px; how far a submenu overlaps its parent row, vertically and horizontally */
	const SUB_OFFSET_Y = 8;
	const SUB_OFFSET_X = 4;

	// what is drawn, never what was declared: a verb left out must not strand its divider
	const drawn = $derived(tidyMenu(items));

	const keyOf = (item: ContextMenuItem, index: number): string =>
		item.id ?? item.label ?? `i${index}`;

	// the handle the single-open-menu registry holds; stable for this instance's
	// lifetime, so claiming and releasing always refer to the same menu
	const handle = { close: (): void => close() };

	// a page that navigates away with a menu open must not leave the registry
	// pointing at a component that no longer exists
	onDestroy(() => releaseMenu(handle));

	/** Open and not already fading out; a toggle that asks during the fade reopens it. */
	export function isOpen(): boolean {
		return mounted && closeTimer === undefined;
	}

	/** Open at viewport coordinates (used for right-click). */
	export async function openAt(x: number, y: number, corner: MenuAnchor = 'topLeft'): Promise<void> {
		// a hover tooltip on what was right-clicked would sit over the menu
		hideTooltip();
		anchor = corner;
		top = y;
		left = x;

		await show();
	}

	/** Open anchored to a trigger element (used for dropdown buttons). */
	export async function openAtElement(
		target: HTMLElement,
		position: 'bottom' | 'top' | 'left' | 'right' = 'bottom',
		spacing = 4
	): Promise<void> {
		const box = target.getBoundingClientRect();

		// the anchor names which corner of the menu lands on the point below
		switch (position) {
			case 'top':
				top = box.y - spacing;
				left = box.x;
				anchor = 'bottomLeft';
				break;

			case 'left':
				top = box.y;
				left = box.x - spacing;
				anchor = 'topRight';
				break;

			case 'right':
				top = box.y;
				left = box.x + box.width + spacing;
				anchor = 'topLeft';
				break;

			default:
				top = box.y + box.height + spacing;
				left = box.x;
				anchor = 'topLeft';
		}

		await show();
	}

	async function show(): Promise<void> {
		// only one menu is open at a time; this closes whatever held the slot,
		// and its onclose resets that trigger, so no button is left looking open
		claimMenu(handle);

		// A reopen that lands inside the close animation must cancel the pending
		// unmount, or the menu is torn down again a frame after it appears and the
		// trigger is left stuck in its open state.
		clearTimeout(closeTimer);
		closeTimer = undefined;
		openSub = null;
		subShown = false;
		mounted = true;

		// an action still settling from an earlier opening belongs to that one;
		// carrying its spinner over would lock every row of this menu until it ends
		opening += 1;
		busy = null;

		if (!view?.contains(document.activeElement)) {
			returnFocus = document.activeElement instanceof HTMLElement
				? document.activeElement
				: null;
		}

		// measure once mounted, so clamping knows the menu's real size
		await tick();

		if (view) {
			const placed = clampMenu(top, left, view.offsetWidth, view.offsetHeight, anchor);

			top = placed.top;
			left = placed.left;

			// the keyboard starts on the first row it can use
			(enabledItems(view)[0] ?? view).focus({ preventScroll: true });
		}

		requestAnimationFrame(() => (shown = true));
	}

	/**
	 * Close the menu.
	 *
	 * @param restoreFocus give focus back to what held it when the menu opened
	 */
	export function close(restoreFocus = true): void {
		if (!mounted || closeTimer !== undefined) {
			return;
		}

		if (restoreFocus && returnFocus?.isConnected) {
			returnFocus.focus({ preventScroll: true });
		}

		returnFocus = null;

		releaseMenu(handle);
		cancelSubClose();
		shown = false;
		openSub = null;
		subShown = false;

		closeTimer = setTimeout(() => {
			mounted = false;
			closeTimer = undefined;
		}, CLOSE_ANIM_MS);

		onclose?.();
	}

	async function run(
		item: ContextMenuItem,
		key: string,
		index: number,
		event: MouseEvent
	): Promise<void> {
		if (item.disabled || item.header || item.separator) {
			return;
		}

		if (item.submenu) {
			void enter(item, index, event);

			return;
		}

		const result = item.action?.();
		const openedAs = opening;

		// an async action keeps its row spinning until it settles
		if (result instanceof Promise) {
			busy = key;

			try {
				await result;
			} finally {
				if (openedAs === opening) {
					busy = null;
				}
			}
		}

		// the menu was reopened meanwhile, maybe on another row; that one is not ours to close
		if (openedAs !== opening) {
			return;
		}

		close();
	}

	/**
	 * Opening/closing submenus on a bare mouseenter makes them impossible to
	 * reach: moving the pointer diagonally towards the submenu crosses the rows
	 * below the parent item and tears it down mid-travel. Closing is therefore
	 * deferred, and entering the submenu (or the parent item again) cancels it.
	 */
	function cancelSubClose(): void {
		if (subCloseTimer === undefined) {
			return;
		}

		clearTimeout(subCloseTimer);
		subCloseTimer = undefined;
	}

	function scheduleSubClose(): void {
		if (openSub === null || subCloseTimer !== undefined) {
			return;
		}

		subCloseTimer = setTimeout(() => {
			subCloseTimer = undefined;
			openSub = null;
			subShown = false;
		}, SUBMENU_CLOSE_DELAY_MS);
	}

	async function enter(item: ContextMenuItem, index: number, event: MouseEvent): Promise<void> {
		cancelSubClose();

		if (!item.submenu || item.disabled) {
			scheduleSubClose();

			return;
		}

		const key = keyOf(item, index);

		if (openSub === key) {
			return;
		}

		const row = (event.currentTarget as HTMLElement).getBoundingClientRect();

		openSub = key;

		// mount unshown so the submenu plays the same fade/scale as the root menu
		subShown = false;
		subTop = row.y - SUB_OFFSET_Y;
		subLeft = row.right - SUB_OFFSET_X;

		await tick();

		if (subView) {
			const placed = clampMenu(
				subTop,
				subLeft,
				subView.offsetWidth,
				subView.offsetHeight,
				'topLeft'
			);

			subTop = placed.top;
			subLeft = placed.left;
		}

		requestAnimationFrame(() => (subShown = true));
	}

	function onWindowDown(event: PointerEvent): void {
		if (!mounted) {
			return;
		}

		const target = event.target as Node;

		if (view?.contains(target) || subView?.contains(target)) {
			return;
		}

		close(false);
	}

	function onWindowKeydown(event: KeyboardEvent): void {
		if (event.key === 'Escape' && mounted) {
			close();
		}
	}

	/** The rows of a menu panel the keyboard can land on. */
	function enabledItems(panel: HTMLElement): HTMLButtonElement[] {
		return [...panel.querySelectorAll<HTMLButtonElement>(':scope > .row > button.item:not(:disabled)')];
	}

	/**
	 * Arrows move between rows, Home and End jump to the ends, a letter jumps
	 * to the next row starting with it, Right opens a submenu and Left leaves it.
	 */
	function onMenuKeydown(event: KeyboardEvent, panel: HTMLElement | undefined, inSub: boolean): void {
		if (!panel) {
			return;
		}

		const items = enabledItems(panel);
		const current = items.indexOf(document.activeElement as HTMLButtonElement);
		let next: HTMLButtonElement | undefined;

		switch (event.key) {
			case 'ArrowDown':
				next = items[(current + 1) % items.length];
				break;

			case 'ArrowUp':
				next = items[(current - 1 + items.length) % items.length];
				break;

			case 'Home':
				next = items[0];
				break;

			case 'End':
				next = items[items.length - 1];
				break;

			case 'ArrowRight': {
				const active = items[current];

				if (active?.classList.contains('has-submenu')) {
					event.preventDefault();
					active.click();

					void tick().then(() => {
						requestAnimationFrame(() => {
							if (subView) {
								enabledItems(subView)[0]?.focus({ preventScroll: true });
							}
						});
					});
				}

				return;
			}

			case 'ArrowLeft':
				if (inSub) {
					event.preventDefault();

					const parent = view?.querySelector<HTMLButtonElement>('button.item.has-submenu.open') ?? null;

					openSub = null;
					subShown = false;
					parent?.focus({ preventScroll: true });
				}

				return;

			case 'Tab':
				// a menu is one stop: Tab leaves it, closed
				close();

				return;

			default:
				if (event.key.length === 1 && /\S/.test(event.key)) {
					const letter = event.key.toLowerCase();
					const ordered = [...items.slice(current + 1), ...items.slice(0, current + 1)];

					next = ordered.find((item) => item.querySelector('.label')?.textContent?.trim().toLowerCase().startsWith(letter));
				}
		}

		if (next) {
			event.preventDefault();
			next.focus({ preventScroll: true });
		}
	}
</script>

<svelte:window
	onpointerdown={onWindowDown}
	onkeydown={onWindowKeydown}
	onresize={() => close(false)}
/>

{#snippet row(item: ContextMenuItem, index: number, key: string, inSub = false)}
	{#if item.separator}
		<div class="separator"></div>
	{:else if item.header}
		<div class="section">{item.label}</div>
	{:else}
		<!-- a disabled button takes no pointer events, so the reason it gives hangs
		     on a wrapper and shows through the kit tooltip, never a native title -->
		<div class="row" use:tooltip={{ content: () => item.hint ?? '', position: 'right' }}>
			<button
				type="button"
				class="item"
				role="menuitem"
				aria-haspopup={item.submenu ? 'menu' : undefined}
				aria-expanded={item.submenu ? openSub === key : undefined}
				class:has-submenu={!!item.submenu}
				class:open={!!item.submenu && openSub === key}
				class:processing={busy === key}
				data-color={item.color ?? 'default'}
				disabled={item.disabled || busy !== null}
				onmouseenter={(event) => (inSub ? cancelSubClose() : void enter(item, index, event))}
				onclick={(event) => run(item, key, index, event)}
			>
				{#if busy === key}
					<span class="ico"><Spinner size="0.875rem" /></span>
				{:else if item.brand && kitConfig().brandIcon}
					{@const BrandIcon = kitConfig().brandIcon!}
					<span class="ico"><BrandIcon name={item.brand} size="0.875rem" /></span>
				{:else if item.icon}
					<span class="ico"><Icon name={item.icon} size="0.875rem" /></span>
				{/if}
				<span class="label">{item.label}</span>
				{#if item.shortcut}
					<span class="shortcut">{shortcutLabel(item.shortcut)}</span>
				{/if}
				{#if item.submenu}
					<span class="arrow"><Icon name="arrowRight" size="0.75rem" /></span>
				{/if}
			</button>
		</div>
	{/if}
{/snippet}

{#if mounted}
	<div
		bind:this={view}
		class="context-menu"
		class:show={shown}
		style:top="{top}px"
		style:left="{left}px"
		style:min-width={minWidth}
		role="menu"
		tabindex="-1"
		onkeydown={(event) => onMenuKeydown(event, view, false)}
		onmouseleave={scheduleSubClose}
	>
		{#if header}
			<div class="header"><span class="title">{header}</span></div>
		{/if}
		{#each drawn as item, i (keyOf(item, i))}
			{@render row(item, i, keyOf(item, i))}
		{/each}
	</div>

	{#each drawn as item, i (keyOf(item, i))}
		{#if item.submenu && openSub === keyOf(item, i)}
			<div
				bind:this={subView}
				class="context-menu sub"
				class:show={subShown}
				style:top="{subTop}px"
				style:left="{subLeft}px"
				style:min-width={minWidth}
				role="menu"
				tabindex="-1"
				onkeydown={(event) => onMenuKeydown(event, subView, true)}
				onmouseenter={cancelSubClose}
				onmouseleave={scheduleSubClose}
			>
				{#each item.submenu as sub, j (keyOf(sub, j))}
					{@render row(sub, j, `${keyOf(item, i)}/${keyOf(sub, j)}`, true)}
				{/each}
			</div>
		{/if}
	{/each}
{/if}

<style lang="scss">
	.context-menu {
		position: fixed;
		display: flex;
		flex-direction: column;

		padding: 0.5rem 0;
		border: 0.1rem solid var(--border);
		border-radius: 0.5rem;
		background: color-mix(in srgb, var(--bg-dropdown) 60%, transparent);
		backdrop-filter: blur(0.5rem);

		user-select: none;
		z-index: var(--z-menu);
		overflow: hidden;

		opacity: 0;
		transform: scaleY(0.9);
		transform-origin: top center;
		box-shadow: rgba(0, 7, 22, 0.1) 0 0 0;

		transition:
			opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1),
			transform 0.3s cubic-bezier(0.16, 1, 0.3, 1),
			box-shadow 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.1s;

		&.show {
			transform: none;
			opacity: 1;
			box-shadow: var(--shadow-dropdown);
		}
	}

	.header {
		background: var(--bg-panel);
		margin-top: -0.5rem;
		margin-bottom: 0.5rem;
		padding: 0.375rem 1rem;
		font-size: 0.75rem;
		border-bottom: 0.1rem solid var(--border-divider);
	}

	.header .title {
		font-weight: 700;
		color: var(--text-heading);
	}

	.section {
		font-size: 0.6875rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.03125rem;
		color: var(--text-secondary);
		padding: 0.375rem 1rem 0.25rem;
	}

	.row {
		display: block;
	}

	.item {
		--tint: var(--text);

		position: relative;
		display: flex;
		flex-direction: row;
		align-items: center;
		width: 100%;
		padding: 0.375rem 1rem 0.375rem 2.25rem;
		background: none;
		border: none;
		text-align: left;
		cursor: pointer;
	}
	// one tint per row drives the icon, the label and the hover wash
	.item {
		&[data-color='accent'] {
			--tint: var(--link);
		}

		&[data-color='success'] {
			--tint: var(--success);
		}

		&[data-color='warning'] {
			--tint: var(--warning);
		}

		&[data-color='danger'] {
			--tint: var(--error);
		}

		&:hover:not(:disabled) {
			background: color-mix(in srgb, var(--tint) 12%, transparent);
		}

		&.has-submenu {
			padding-right: 2rem;
		}

		// the wrapper takes the hover, so the reason's tooltip still shows
		&:disabled {
			opacity: 0.4;
			cursor: default;
			pointer-events: none;
		}

		&.processing {
			opacity: 0.6;
			cursor: default;
		}
	}

	.ico {
		position: absolute;
		top: 50%;
		left: 0.875rem;
		display: inline-flex;
		transform: translateY(-50%);
		color: var(--tint);
	}

	.arrow {
		position: absolute;
		top: 50%;
		right: 0.875rem;
		display: inline-flex;
		transform: translateY(-50%);
		color: var(--text-secondary);
	}

	.label {
		font-size: 0.875rem;
		font-weight: 400;
		line-height: 1.25rem;
		white-space: nowrap;
		color: var(--tint);
	}

	// pushed to the row's right edge; dimmed further on a disabled row
	.shortcut {
		margin-left: auto;
		padding-left: 1.5rem;
		font-family: var(--font);
		font-size: 0.75rem;
		line-height: 1.25rem;
		white-space: nowrap;
		color: var(--text-secondary);

		.item:disabled & {
			color: var(--text-disabled);
		}
	}

	.separator {
		margin: 0.375rem 1rem;
		height: 0.1rem;
		background: var(--border-divider);
	}
</style>
