<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { onMount } from 'svelte';
	import { DARK_COLORS, LIGHT_COLORS, PRIMARY_FALLBACK, brighten, resolveColor } from '../palette';

	/**
	 * An animated triangle field: triangles rise through the parent element
	 * forever. `fill` paints them in shades of the colour; `border` outlines
	 * them and swaps to a lifted shade on hover of the nearest `.tri-host`.
	 * The parent must be positioned; the field fills it and sits behind its
	 * content.
	 */
	let {
		color = 'primary',
		count = 38,
		style = 'fill',
		hoverable = false,
		speed = 34,
		scale = 2,
		range = [0.4, 3]
	}: {
		/** A palette name, `primary`, or any CSS colour */
		color?: string;
		count?: number;
		style?: 'fill' | 'border';
		hoverable?: boolean;
		/** Seconds for a triangle of scale 1 to cross the element */
		speed?: number;
		/** Base size multiplier (52px times scale) */
		scale?: number;
		/** Per-triangle size range, as multipliers of the base size */
		range?: [number, number];
	} = $props();

	interface Triangle {
		points: string;
		left: number;
		height: number;
		delay: number;
		duration: number;
		brightness: number;
	}

	const id = $props.id();
	const SIN60 = 0.8660254;

	let host: SVGSVGElement | null = $state(null);
	let width = $state(0);
	let height = $state(0);
	let resolved = $state(PRIMARY_FALLBACK);

	// colours ease only once the real one is in: otherwise every button that
	// appears would fade from the fallback to its own colour
	let ready = $state(false);

	// random, so drawn only in the browser: a prerendered page and its
	// hydration would otherwise disagree on every polygon
	let mounted = $state(false);

	const lifted = $derived(brighten(resolved, 20));

	const between = (min: number, max: number): number => Math.random() * (max - min) + min;

	function randomBrightness(): number {
		if (DARK_COLORS.has(color)) {
			return between(1.1, 1.3);
		}

		if (LIGHT_COLORS.has(color)) {
			return between(0.96, 1.05);
		}

		return between(0.9, 1.2);
	}

	const triangles: Triangle[] = $derived.by(() => {
		const out: Triangle[] = [];

		if (!mounted) {
			return out;
		}

		const base = 52 * scale;

		for (let i = 0; i < count; i++) {
			const factor = between(range[0], range[1]);
			const side = base * factor;
			const dh = side * SIN60;

			out.push({
				points: `${side / 2},0 0,${dh} ${side},${dh}`,
				left: between(-10, 85),
				height: dh,
				delay: between(-speed / 2, speed / 2),
				duration: speed / factor,
				brightness: style === 'fill'
					? randomBrightness()
					: 1
			});
		}

		return out;
	});

	onMount(() => {
		const parent = host?.parentElement;

		mounted = true;

		if (!host || !parent) {
			return;
		}

		resolved = resolveColor(color, parent);

		const frame = requestAnimationFrame(() => (ready = true));

		const measure = (): void => {
			width = parent.clientWidth;
			height = parent.clientHeight;
		};

		measure();

		const observer = typeof ResizeObserver === 'function'
			? new ResizeObserver(measure)
			: null;

		observer?.observe(parent);

		return () => {
			cancelAnimationFrame(frame);
			observer?.disconnect();
		};
	});

	$effect(() => {
		if (host) {
			resolved = resolveColor(color, host.parentElement);
		}
	});
</script>

<svg
	bind:this={host}
	class="triangles"
	class:hoverable
	class:ready
	data-style={style}
	viewBox="0 0 {width} {height}"
	style:--background={resolved}
	style:--background-up={lifted}
	aria-hidden="true"
>
	{#each triangles as triangle, index (index)}
		<polygon
			points={triangle.points}
			style:--left="{triangle.left}%"
			style:--height="{triangle.height}px"
			style:animation-delay="{triangle.delay}s"
			style:animation-duration="{triangle.duration}s"
			style:filter={style === 'fill' ? `brightness(${triangle.brightness})` : undefined}
		/>
	{/each}
	<!-- after the triangles: the gradient covers them at the bottom and fades out upwards, so they rise into view -->
	{#if style === 'border'}
		<defs>
			<linearGradient id="{id}-a" gradientTransform="rotate(-90 0.5 0.5)">
				<stop offset="0" stop-color={resolved} stop-opacity="1" />
				<stop offset="0.1" stop-color={resolved} stop-opacity="0.9" />
				<stop offset="1" stop-color={resolved} stop-opacity="0" />
			</linearGradient>
			<linearGradient id="{id}-b" gradientTransform="rotate(90 0.5 0.5)">
				<stop offset="0" stop-color={lifted} stop-opacity="1" />
				<stop offset="0.1" stop-color={lifted} stop-opacity="0.9" />
				<stop offset="1" stop-color={lifted} stop-opacity="0" />
			</linearGradient>
		</defs>
		<rect class="rect1" {width} {height} fill="url(#{id}-a)" />
		{#if hoverable}
			<rect class="rect2" {width} {height} fill="url(#{id}-b)" />
		{/if}
	{/if}
</svg>

<style lang="scss">
	.triangles {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		background-color: var(--background);
		overflow: hidden;
		pointer-events: none;
		transition: background-color 1s cubic-bezier(0.06, 0.81, 0, 0.98);

		polygon {
			transform: translate(var(--left), 100%);
			fill: var(--background);
			will-change: transform;
			animation-name: tri-rise;
			animation-timing-function: linear;
			animation-iteration-count: infinite;
			transition:
				fill 1s cubic-bezier(0.06, 0.81, 0, 0.98),
				stroke 1s cubic-bezier(0.06, 0.81, 0, 0.98);
		}

		rect {
			transition: opacity 1s cubic-bezier(0.06, 0.81, 0, 0.98);
		}

		.rect2 {
			opacity: 0;
		}

		&:not(.ready),
		&:not(.ready) polygon,
		&:not(.ready) rect {
			transition: none;
		}

		&[data-style='border'] polygon {
			fill: transparent;
			stroke: var(--background-up);
			stroke-width: 2;
		}
	}

	// the parent's hover reaches the field through :global, since the field is
	// the parent's child and the parent belongs to another component
	:global(.tri-host:hover) > .triangles.hoverable[data-style='border'] {
		background-color: var(--background-up);

		polygon {
			stroke: var(--background);
		}

		.rect1 {
			opacity: 0;
		}

		.rect2 {
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.triangles polygon {
			animation: none;
			transform: translate(var(--left), 30%);
		}
	}

	@keyframes tri-rise {
		0% {
			transform: translate(var(--left), 100%);
		}

		100% {
			transform: translate(var(--left), calc(0px - var(--height)));
		}
	}
</style>
