<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	/**
	 * A value picked along a track: a native range input, so arrows, Page Up and
	 * Down, Home and End and screen readers all work, drawn as the kit's track
	 * with the filled part in the link colour. The value it shows beside the
	 * track goes through `format`.
	 *
	 * `ticks` draws a scale under the track, one tick per step while they fit
	 * and a coarser scale on real step boundaries when they do not, so a stepped
	 * setting looks stepped. `ends` labels the two ends of that scale.
	 */
	let {
		value = $bindable(0),
		min = 0,
		max = 100,
		step = 1,
		label,
		showLabel = true,
		format = (current: number) => String(current),
		showValue = true,
		ticks = false,
		ends = false,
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
		/** show the label; off when the field's own label is elsewhere, and `label` only names it */
		showLabel?: boolean;
		/** how the value reads beside the track and at its ends */
		format?: (value: number) => string;
		showValue?: boolean;
		/** a tick scale under the track */
		ticks?: boolean;
		/** the minimum and the maximum under the track's ends */
		ends?: boolean;
		disabled?: boolean;
		/** the whole slider's width, label and readout included, as a CSS length; without it the track is 12rem */
		width?: string;
		id?: string;
		onchange?: (value: number) => void;
	} = $props();

	// ticks stop being readable long before they stop fitting
	const MAX_TICKS = 40;

	// px, not rem: measured layout geometry, compared against the spacing below
	// which a row of ticks stops reading as ticks and becomes a hatch
	const MIN_TICK_GAP = 14;
	const THUMB = 16;

	let railWidth = $state(0);

	const percent = $derived(max > min ? ((Math.min(max, Math.max(min, value)) - min) / (max - min)) * 100 : 0);
	const steps = $derived(step > 0 ? Math.round((max - min) / step) : 0);

	/**
	 * How many intervals to tick. A range with more steps than the track can show
	 * gets a coarser scale rather than none: a divisor of the step count keeps the
	 * ticks on real step boundaries, and with no usable divisor (a prime count)
	 * an even split still reads as a scale.
	 */
	const tickCount = $derived.by(() => {
		// nothing is drawn until the rail is measured: a first paint at another
		// density, corrected a frame later, is worse than a frame without ticks
		if (!ticks || steps <= 1 || railWidth === 0) {
			return 0;
		}

		const room = Math.max(2, Math.floor((railWidth - THUMB) / MIN_TICK_GAP));

		if (steps <= room) {
			return steps;
		}

		for (let count = Math.min(room, MAX_TICKS); count >= 4; count -= 1) {
			if (steps % count === 0) {
				return count;
			}
		}

		return Math.min(room, 10);
	});

	function input(event: Event): void {
		value = Number((event.currentTarget as HTMLInputElement).value);
		onchange?.(value);
	}
</script>

<span class="slider" class:disabled class:sized={width !== undefined} class:scaled={ticks || ends} style:width>
	{#if showLabel}
		<span class="lbl">{label}</span>
	{/if}
	<span class="track">
		<span class="rail" bind:clientWidth={railWidth}>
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
				oninput={input}
			/>
			{#if tickCount > 0}
				<!-- a repeating gradient: forty tick elements per slider would be forty
				     nodes for something purely decorative -->
				<span class="ticks" style:background-size="calc(100% / {tickCount}) 100%"></span>
			{/if}
		</span>
		{#if ends}
			<span class="ends">
				<span>{format(min)}</span>
				<span>{format(max)}</span>
			</span>
		{/if}
	</span>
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
		max-width: 100%;
		font-size: 0.875rem;

		// a given width belongs to the whole slider, and the track takes what the
		// label and the readout leave
		&.sized {
			display: flex;

			.track {
				flex: 1;
				width: auto;
			}
		}

		// a scale under the track would pull the label and the readout off the
		// track's line if they were centred on the whole column, so they sit on
		// the input's 1rem line instead
		&.scaled {
			align-items: flex-start;

			.lbl,
			.val {
				line-height: 1rem;
			}
		}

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

	.track {
		display: flex;
		flex-direction: column;
		width: 12rem;
		min-width: 6rem;
	}

	// holds the input and the tick row measured against it
	.rail {
		position: relative;
		display: block;

		.scaled & {
			padding-bottom: 0.375rem;
		}
	}

	// inset by half a thumb at each end, so the scale spans the thumb's own travel
	// rather than the input's full width
	.ticks {
		position: absolute;
		left: 0.5rem;
		right: 0.5rem;
		bottom: 0;
		height: 0.25rem;
		background-image: linear-gradient(to right, var(--border) 0 var(--hairline), transparent var(--hairline));
		background-repeat: repeat-x;
		pointer-events: none;
	}

	// the ends label the scale; ticks alone say "it steps" but not between what
	.ends {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
		font-size: 0.75rem;
		line-height: 1;
		color: var(--text-secondary);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	input {
		appearance: none;
		display: block;
		width: 100%;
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
