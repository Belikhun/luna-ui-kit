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
	 * setting looks stepped. The two end marks are longer, and the marks the
	 * value has reached take the fill's colour. `ends` labels the two ends of
	 * that scale, each label starting or ending on its end mark.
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
	 * Where the marks go, as fractions of the track. Every mark is a real stop
	 * the thumb can land on: every step when they fit, else every k-th step,
	 * preferring a k that divides the range so the marks come out even. When
	 * none does (a prime count) the last stride is shorter, and a mark that
	 * would crowd the maximum is dropped rather than drawn half a gap from it.
	 */
	const tickStops = $derived.by((): number[] => {
		// nothing is drawn until the rail is measured: a first paint at another
		// density, corrected a frame later, is worse than a frame without ticks
		if (!ticks || steps <= 1 || railWidth === 0) {
			return [];
		}

		const room = Math.min(MAX_TICKS, Math.max(2, Math.floor((railWidth - THUMB) / MIN_TICK_GAP)));
		let stride = Math.ceil(steps / room);

		for (let candidate = stride; candidate <= stride * 2 && candidate < steps; candidate += 1) {
			if (steps % candidate === 0) {
				stride = candidate;

				break;
			}
		}

		const stops: number[] = [];

		for (let at = 0; at < steps; at += stride) {
			stops.push(at);
		}

		const lastInner = stops.at(-1) ?? 0;

		if (lastInner > 0 && steps - lastInner <= stride / 2) {
			stops.pop();
		}

		stops.push(steps);

		return stops.map((at) => at / steps);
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
			{#if tickStops.length > 0}
				<!-- one mark per stop, each placed by its own percentage: a repeating
				     background tile is rounded to whole pixels, and that error adds up
				     along the track until the marks drift off the thumb's stops -->
				<span class="ticks" aria-hidden="true">
					{#each tickStops as stop (stop)}
						<span class:end={stop === 0 || stop === 1} class:on={stop * 100 <= percent} style:left="{stop * 100}%"></span>
					{/each}
				</span>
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
		<!-- the readout is as wide as its widest value, so the track beside it
		     keeps its length (and its ends their place) as the value changes -->
		<span class="val">
			<span>{format(value)}</span>
			<span class="sizer" aria-hidden="true">{format(min)}</span>
			<span class="sizer" aria-hidden="true">{format(max)}</span>
		</span>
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
		display: inline-grid;
		flex-shrink: 0;
		min-width: 4rem;
		color: var(--text-secondary);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;

		> span {
			grid-area: 1 / 1;
		}

		.sizer {
			visibility: hidden;
		}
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
		// keeps the input's z-index from reaching past the slider
		isolation: isolate;

		// room for the end marks, which reach 0.25rem below the input's box
		.scaled & {
			padding-bottom: 0.25rem;
		}
	}

	// inset by half a thumb at each end, so the scale spans the thumb's own travel
	// rather than the input's full width. The marks hang 0.125rem under the
	// track line (which ends 0.625rem down the input), not under the thumb's
	// box: a scale that touches its track reads as a ruler, one that floats
	// below it reads as a row of dots
	.ticks {
		position: absolute;
		top: 0.75rem;
		left: 0.5rem;
		right: 0.5rem;
		height: 0.5rem;
		pointer-events: none;

		> span {
			position: absolute;
			top: 0;
			width: var(--hairline);
			height: 0.25rem;
			background: var(--border-input);
			transform: translateX(-50%);

			// the two labelled stops: twice the length, in the labels' own colour
			&.end {
				height: 0.5rem;
				background: var(--text-secondary);
			}

			// the scale fills with the track. After `.end`, so a reached end
			// mark is filled too
			&.on {
				background: var(--link);
			}
		}
	}

	// the ends label the scale; ticks alone say "it steps" but not between what.
	// Inset like the ticks, so each label starts or ends on its end mark
	.ends {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
		margin-top: 0.25rem;
		padding: 0 0.5rem;
		font-size: 0.75rem;
		line-height: 1;
		color: var(--text-secondary);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	input {
		// above the tick row, so the thumb covers the mark it stands on
		position: relative;
		z-index: 1;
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
