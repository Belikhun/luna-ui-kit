<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	/**
	 * A value picked along a track: a native range input, so arrows, Page Up and
	 * Down, Home and End and screen readers all work, drawn as the kit's track
	 * with the filled part in the link colour. The value it shows beside the
	 * track goes through `format`.
	 */
	let {
		value = $bindable(0),
		min = 0,
		max = 100,
		step = 1,
		label,
		format = (current: number) => String(current),
		showValue = true,
		disabled = false,
		width,
		id,
		onchange
	}: {
		value?: number;
		min?: number;
		max?: number;
		step?: number;
		/** names the slider for screen readers and is shown before the track */
		label: string;
		/** how the value reads beside the track */
		format?: (value: number) => string;
		showValue?: boolean;
		disabled?: boolean;
		/** the track's width, as a CSS length */
		width?: string;
		id?: string;
		onchange?: (value: number) => void;
	} = $props();

	const percent = $derived(max > min ? ((value - min) / (max - min)) * 100 : 0);

	function input(event: Event): void {
		value = Number((event.currentTarget as HTMLInputElement).value);
		onchange?.(value);
	}
</script>

<span class="slider" class:disabled>
	<span class="lbl">{label}</span>
	<input
		type="range"
		{id}
		{min}
		{max}
		{step}
		{value}
		{disabled}
		aria-label={label}
		aria-valuetext={format(value)}
		style:--pct="{percent}%"
		style:width
		oninput={input}
	/>
	{#if showValue}
		<span class="val">{format(value)}</span>
	{/if}
</span>

<style lang="scss">
	.slider {
		display: inline-flex;
		align-items: center;
		gap: 0.75rem;
		min-width: 0;
		font-size: 0.875rem;

		&.disabled {
			opacity: 0.5;
		}
	}

	.lbl {
		color: var(--text-label);
		font-weight: 700;
		white-space: nowrap;
	}

	.val {
		min-width: 4rem;
		color: var(--text-secondary);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	input {
		appearance: none;
		flex: 1;
		width: 12rem;
		min-width: 6rem;
		height: 1rem;
		margin: 0;
		background: transparent;
		cursor: pointer;

		&:disabled {
			cursor: not-allowed;
		}

		&:focus-visible {
			outline: none;

			&::-webkit-slider-thumb {
				box-shadow: var(--focus-ring);
			}

			&::-moz-range-thumb {
				box-shadow: var(--focus-ring);
			}
		}

		// the track: filled in the link colour up to the thumb
		&::-webkit-slider-runnable-track {
			height: 0.25rem;
			border-radius: 0.125rem;
			background: linear-gradient(to right, var(--link) var(--pct), var(--bg-track) var(--pct));
		}

		&::-moz-range-track {
			height: 0.25rem;
			border-radius: 0.125rem;
			background: var(--bg-track);
		}

		&::-moz-range-progress {
			height: 0.25rem;
			border-radius: 0.125rem;
			background: var(--link);
		}

		&::-webkit-slider-thumb {
			appearance: none;
			width: 1rem;
			height: 1rem;
			margin-top: -0.375rem;
			border: 0.1875rem solid var(--link);
			border-radius: 50%;
			background: var(--bg-panel);
			transition: transform 0.15s ease;
		}

		&::-moz-range-thumb {
			box-sizing: border-box;
			width: 1rem;
			height: 1rem;
			border: 0.1875rem solid var(--link);
			border-radius: 50%;
			background: var(--bg-panel);
		}

		&:active::-webkit-slider-thumb {
			transform: scale(1.15);
		}
	}
</style>
