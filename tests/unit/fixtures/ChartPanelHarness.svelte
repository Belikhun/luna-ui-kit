<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { createRawSnippet } from 'svelte';
	import ChartPanel from '../../../src/lib/components/ChartPanel.svelte';

	type Status = 'ready' | 'loading' | 'empty' | 'error' | 'denied';

	/** A ChartPanel whose status and headline a test drives through `expose`. */
	let { expose }: { expose: (set: (status: Status, headline?: string) => void) => void } = $props();

	let status: Status = $state('loading');
	let headline: string | undefined = $state(undefined);

	// read once on purpose: the test receives the setter a single time
	// svelte-ignore state_referenced_locally
	expose((next, line) => {
		status = next;
		headline = line;
	});

	const chart = createRawSnippet(() => ({ render: () => '<svg class="plot"></svg>' }));
</script>

<ChartPanel title="Requests" {status} {headline} children={chart} />
