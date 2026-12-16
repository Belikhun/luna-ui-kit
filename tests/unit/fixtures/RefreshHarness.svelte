<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import RefreshControl from '../../../src/lib/components/RefreshControl.svelte';
	import type { RefreshReason } from '../../../src/lib/components/refresh';

	/** A RefreshControl wired the usual way: the screen's `loading` follows its refresh. */
	let { calls, hold }: { calls: RefreshReason[]; hold: () => Promise<void> } = $props();

	let loading = $state(false);

	async function refresh(reason: RefreshReason): Promise<void> {
		calls.push(reason);
		loading = true;

		try {
			await hold();
		} finally {
			loading = false;
		}
	}
</script>

<RefreshControl onrefresh={refresh} {loading} lastUpdated={Date.now()} storageKey="passive-test" />
