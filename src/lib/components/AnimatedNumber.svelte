<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { ANIMATED_NUMBER_MS, tweenValue } from './animatednumber';

	/**
	 * A figure that rolls to its new value when it changes, so a refresh that
	 * moves a number shows which way it went. The first value is drawn as it
	 * is; a change eases from what is on screen (a change mid-roll starts from
	 * where the roll got to). Null is the dash and is never animated, nor is a
	 * change under reduced motion. A screen reader reads only the value.
	 */
	let {
		value,
		format = (shown: number) => String(shown),
		duration = ANIMATED_NUMBER_MS,
		empty = '–'
	}: {
		value: number | null;
		/** Writes a value, the final one and every one on the way */
		format?: (value: number) => string;
		/** Milliseconds a change takes */
		duration?: number;
		/** What a null value reads as */
		empty?: string;
	} = $props();

	let shown = $state<number | null>(untrack(() => value));
	let frame = 0;

	function stop(): void {
		if (frame) {
			cancelAnimationFrame(frame);
			frame = 0;
		}
	}

	function still(): boolean {
		return typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
	}

	$effect(() => {
		const target = value;

		untrack(() => {
			stop();

			const from = shown;

			if (target === null || from === null || from === target || duration <= 0 || still()) {
				shown = target;

				return;
			}

			const start = performance.now();

			const step = (now: number): void => {
				const progress = Math.min(1, (now - start) / duration);

				shown = progress >= 1
					? target
					: tweenValue(from, target, progress);
				frame = progress >= 1
					? 0
					: requestAnimationFrame(step);
			};

			frame = requestAnimationFrame(step);
		});
	});

	onDestroy(stop);
</script>

<!-- no whitespace between the parts: a space would sit inside a link's underline -->
<span class="animated-number"><span aria-hidden="true">{shown === null ? empty : format(shown)}</span><span class="final">{value === null ? empty : format(value)}</span></span>

<style lang="scss">
	.animated-number {
		position: relative;
		font-variant-numeric: tabular-nums;
	}

	// what a screen reader gets: the value, not every step of the roll
	.final {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
