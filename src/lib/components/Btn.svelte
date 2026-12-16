<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import Spinner from './Spinner.svelte';
	import TriangleBackground from './TriangleBackground.svelte';
	import { BUTTON_COLORS, LIGHT_COLORS, cssColor } from '../palette';
	import { tooltip } from '../tooltip.svelte';

	/**
	 * The kit's button: a pill with a bold, letter-spaced label. Variants:
	 * `normal` (outline in the link colour), `primary` (filled, with the rising
	 * triangle field), `danger` (red outline), `link` (text only), `icon`
	 * (borderless icon) and `tool` (round outline, icon only).
	 *
	 * `onclick` may return a promise: the button shows its spinner until it
	 * settles, and keeps its size meanwhile. `holdToConfirm` makes a
	 * destructive verb wait for a held press. With `href` it renders as a link.
	 */
	let {
		variant = 'normal',
		color,
		size = 'control',
		icon,
		iconAlign = 'left',
		caret = false,
		disabled = false,
		loading = $bindable(false),
		triangles,
		holdToConfirm,
		href,
		external = false,
		title,
		label,
		type = 'button',
		pressed,
		onclick,
		onconfirm,
		children
	}: {
		variant?: 'normal' | 'primary' | 'danger' | 'link' | 'icon' | 'tool';
		/** A palette name (`primary`, `pink`, `green`, …) or any CSS colour; overrides the variant's */
		color?: string;
		/** `large` is the tall button of a sign-in form or an empty state */
		size?: 'control' | 'large';
		icon?: string;
		iconAlign?: 'left' | 'right';
		caret?: boolean;
		disabled?: boolean;
		loading?: boolean;
		/** The rising triangle field behind a filled button; on by default for `primary` */
		triangles?: boolean;
		/** Seconds the press must be held before `onconfirm` runs */
		holdToConfirm?: number;
		href?: string;
		/** With `href`: open it in a new tab, for a link that leaves the app */
		external?: boolean;
		/** Shown by the kit tooltip; the accessible name of an icon-only button without `label` */
		title?: string;
		/** Accessible name; an icon-only button needs one (falls back to `title`) */
		label?: string;
		type?: 'button' | 'submit';
		/** A toggle (a filter preset): its state is announced and drawn as a tint */
		pressed?: boolean;
		onclick?: (event: MouseEvent) => unknown;
		onconfirm?: () => unknown;
		children?: Snippet;
	} = $props();

	type Face = 'fill' | 'outline' | 'text' | 'icon';

	const FACES: Record<string, Face> = {
		primary: 'fill',
		normal: 'outline',
		danger: 'outline',
		tool: 'outline',
		link: 'text',
		// quoted so the glyph scan does not read the face name as an icon
		'icon': 'icon'
	};

	const face: Face = $derived(FACES[variant] ?? 'outline');

	const tone = $derived.by(() => {
		if (color) {
			return cssColor(color, BUTTON_COLORS);
		}

		if (variant === 'primary') {
			return 'var(--primary)';
		}

		if (variant === 'danger') {
			return 'var(--error)';
		}

		if (variant === 'icon') {
			return 'var(--text)';
		}

		return 'var(--link)';
	});

	// text on a filled face: the theme's dark ink on the primary and on light
	// palette colours, white on everything else
	const ink = $derived(
		!color || color === 'primary' || LIGHT_COLORS.has(color)
			? 'var(--primary-text)'
			: '#ffffff'
	);

	const hasTriangles = $derived(face === 'fill' && (triangles ?? variant === 'primary'));
	const inactive = $derived(disabled || loading);

	// an icon alone says nothing to a screen reader
	const ariaLabel = $derived(label ?? (children ? undefined : title));

	let progress = $state(0);
	let confirmed = false;
	let frame: number | null = null;
	let resetTimer: ReturnType<typeof setTimeout> | null = null;

	async function click(event: MouseEvent): Promise<void> {
		if (inactive || holdToConfirm !== undefined || !onclick) {
			return;
		}

		const result = onclick(event);

		if (result instanceof Promise) {
			loading = true;

			try {
				await result;
			} finally {
				loading = false;
			}
		}
	}

	// the hold fills linearly and drains with an in-quart ease
	const linear = (at: number): number => at;
	const inQuart = (at: number): number => at * at * at * at;

	function animate(from: number, to: number, duration: number, easing: (at: number) => number, done?: () => void): void {
		if (frame !== null) {
			cancelAnimationFrame(frame);
		}

		const start = performance.now();

		const step = (now: number): void => {
			const ratio = duration <= 0
				? 1
				: Math.min(1, (now - start) / duration);

			progress = from + (to - from) * easing(ratio);

			if (ratio < 1) {
				frame = requestAnimationFrame(step);
			} else {
				frame = null;
				done?.();
			}
		};

		frame = requestAnimationFrame(step);
	}

	function holdStart(): void {
		if (holdToConfirm === undefined || inactive || confirmed) {
			return;
		}

		if (resetTimer) {
			clearTimeout(resetTimer);
			resetTimer = null;
		}

		animate(progress, 1, holdToConfirm * 1000 * (1 - progress), linear, async () => {
			confirmed = true;
			progress = 0;
			loading = true;

			try {
				await onconfirm?.();
			} finally {
				loading = false;
				confirmed = false;
			}
		});
	}

	function holdEnd(): void {
		if (holdToConfirm === undefined || confirmed) {
			return;
		}

		if (frame !== null) {
			cancelAnimationFrame(frame);
			frame = null;
		}

		const hold = holdToConfirm;

		// let go and the fill stays a moment, then drains
		resetTimer = setTimeout(() => {
			animate(progress, 0, hold * 600 * progress, inQuart);
		}, Math.max(500, hold * 500));
	}

	// the keyboard holds the same way: Space or Enter held down
	function keyDown(event: KeyboardEvent): void {
		if (holdToConfirm === undefined || event.repeat || (event.key !== ' ' && event.key !== 'Enter')) {
			return;
		}

		event.preventDefault();
		holdStart();
	}

	function keyUp(event: KeyboardEvent): void {
		if (holdToConfirm === undefined || (event.key !== ' ' && event.key !== 'Enter')) {
			return;
		}

		holdEnd();
	}
</script>

{#snippet content()}
	{#if hasTriangles}
		<TriangleBackground color={color ?? 'primary'} count={3} style="border" hoverable scale={1.6} speed={16} />
	{/if}
	{#if holdToConfirm !== undefined}
		<span class="ripple" style:width="{progress * 100}%"></span>
	{/if}
	{#if icon && iconAlign === 'left'}<Icon name={icon} />{/if}
	{#if children}<span class="text">{@render children()}</span>{/if}
	{#if icon && iconAlign === 'right'}<Icon name={icon} />{/if}
	{#if caret}<Icon name="caretDown" size="0.75em" />{/if}
	{#if loading}<span class="spinner"><Spinner size="1.125em" width={3} /></span>{/if}
{/snippet}

{#snippet body()}
	{#if href && !inactive}
		<a
			class="btn {variant} face-{face} size-{size} tri-host"
			class:tri={hasTriangles}
			class:pressed
			class:icon-only={!children}
			style:--tone={tone}
			style:--ink={ink}
			{href}
			aria-label={ariaLabel}
			target={external ? '_blank' : undefined}
			rel={external ? 'noreferrer' : undefined}
		>
			{@render content()}
		</a>
	{:else}
		<button
			class="btn {variant} face-{face} size-{size} tri-host"
			class:tri={hasTriangles}
			class:pressed
			class:icon-only={!children}
			class:holding={holdToConfirm !== undefined}
			data-loading={loading ? 'true' : undefined}
			style:--tone={tone}
			style:--ink={ink}
			aria-label={ariaLabel}
			aria-pressed={pressed}
			aria-busy={loading ? 'true' : undefined}
			{type}
			disabled={inactive}
			onclick={click}
			onpointerdown={holdStart}
			onpointerup={holdEnd}
			onpointerleave={holdEnd}
			onpointercancel={holdEnd}
			onkeydown={keyDown}
			onkeyup={keyUp}
		>
			{@render content()}
		</button>
	{/if}
{/snippet}

<!-- `title` is shown by the kit tooltip, never the browser's: on a wrapper, since a
     disabled button receives no pointer events and its reason is what the tooltip
     is for. Without a title the button renders bare. -->
{#if title}
	<span class="tip" use:tooltip={{ content: title }}>
		{@render body()}
	</span>
{:else}
	{@render body()}
{/if}

<style lang="scss">
	.tip {
		display: inline-flex;

		// the wrapper takes the pointer, so a disabled button still explains itself
		> :global(.btn:disabled) {
			pointer-events: none;
		}
	}

	.btn {
		position: relative;
		display: inline-flex;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		border-radius: var(--radius-button);
		border: none;
		background-color: var(--tone);
		color: var(--ink);
		font-family: var(--font);
		font-size: 0.75rem;
		font-weight: 700;
		line-height: 1.25rem;
		letter-spacing: 0.0375rem;
		text-align: center;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		overflow: hidden;
		user-select: none;
		z-index: 0;
		transition:
			filter 1s cubic-bezier(0.06, 0.81, 0, 0.98),
			transform 0.6s $ease-out,
			background-color 0.2s;

		// layers over the triangle field: the hold ripple, then the label
		> .ripple,
		> .spinner {
			position: absolute;
			z-index: 1;
		}

		> .text,
		> :global(icon) {
			position: relative;
			z-index: 2;
		}

		> :global(icon) {
			font-size: 0.875rem;
		}

		&:focus-visible {
			@include focus-ring;
		}

		&:not(.holding):not(:disabled):active {
			transform: scale(0.9);
			transition:
				filter 1s cubic-bezier(0.06, 0.81, 0, 0.98),
				transform 1.2s cubic-bezier(0.215, 0.61, 0.355, 1);
		}

		&:disabled {
			filter: brightness(0.6);
			cursor: not-allowed;
		}

		&[data-loading='true'] {
			filter: brightness(0.8);
			cursor: progress;

			> .text,
			> :global(icon) {
				visibility: hidden;
			}
		}
	}

	// sizes: the control height keeps toolbars, inputs and table rows in line
	.size-control {
		height: var(--control-h);
		min-height: var(--control-h);
		padding: 0 1rem;
	}

	.size-large {
		min-height: 2.375rem;
		padding: 0.5rem 1rem;

		> :global(icon) {
			font-size: 1rem;
		}
	}

	// a filled face without the field lights up on hover; the field has a hover of its own
	.face-fill {
		&:not(.tri):not(:disabled):hover {
			filter: brightness(1.2);
		}

		&.pressed:not(:disabled) {
			box-shadow: inset 0 0 0 var(--border-control) color-mix(in srgb, var(--ink) 40%, transparent);
		}
	}

	.face-outline,
	.face-text,
	.face-icon {
		background-color: transparent;
		color: var(--tone);
	}

	.face-outline {
		border: var(--border-control) solid currentColor;
	}

	.face-text {
		padding-left: 0.5rem;
		padding-right: 0.5rem;
	}

	.face-outline,
	.face-text {
		&:not(:disabled):hover {
			background-color: color-mix(in srgb, currentColor 12%, transparent);
		}

		&.pressed:not(:disabled) {
			background-color: color-mix(in srgb, currentColor 20%, transparent);
		}

		&:disabled {
			color: var(--text-disabled);
			filter: none;
		}
	}

	.face-icon {
		padding: 0 0.375rem;
		border-radius: 0.5rem;

		&:not(:disabled):hover {
			color: var(--link);
		}

		&.pressed:not(:disabled) {
			color: var(--link);
			background-color: color-mix(in srgb, var(--link) 12%, transparent);
		}

		&:disabled {
			color: var(--text-disabled);
			filter: none;
		}
	}

	// round, icon only (the refresh button)
	.tool {
		width: var(--control-h);
		padding: 0;
		border-radius: 50%;
	}

	.text {
		white-space: nowrap;
	}

	.spinner {
		top: 50%;
		left: 50%;
		display: inline-flex;
		transform: translate(-50%, -50%);
	}

	.ripple {
		top: 0;
		left: 0;
		height: 100%;
		width: 0;
		opacity: 0.4;
		background-color: var(--ink);
		pointer-events: none;
	}
</style>
