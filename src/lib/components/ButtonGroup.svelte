<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import type { Snippet } from 'svelte';

	/**
	 * Buttons that belong together joined into one pill: inner corners
	 * squared, a thin seam between segments (reload with hard reload,
	 * import with export). A segment is a `Btn` or anything wrapping one (a
	 * tooltip span).
	 */
	let { children, label }: { children: Snippet; label?: string } = $props();
</script>

<span class="btn-group" role="group" aria-label={label}>{@render children()}</span>

<style lang="scss">
	.btn-group {
		display: inline-flex;
		align-items: stretch;
		isolation: isolate;

		// the gap between two segments; SplitBtn paints its seam at the same width
		--seam: 0.125rem;

		> :global(*) {
			display: inline-flex;
		}

		// the segments are other components, so every selector reaches through
		// :global; a segment is either the button itself or a span around one
		> :global(*:not(:first-child)),
		> :global(*:not(:first-child) .btn),
		> :global(.btn:not(:first-child)) {
			border-top-left-radius: 0;
			border-bottom-left-radius: 0;
		}

		> :global(*:not(:last-child)),
		> :global(*:not(:last-child) .btn),
		> :global(.btn:not(:last-child)) {
			border-top-right-radius: 0;
			border-bottom-right-radius: 0;
		}

		// the seam: a sliver of the page between two segments
		> :global(*:not(:first-child)) {
			margin-left: var(--seam);
		}
	}
</style>
