<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { Btn, Flash, Notifications, Notify, tooltip, withNotification } from '$lib';
	import type { MessagesState } from './messages.scene';

	let { state = $bindable() }: { state: MessagesState } = $props();

	$effect(() => {
		// cards belong to the page, not the stage: a fresh stage starts clean
		Notifications.clear();

		return () => Notifications.clear();
	});

	function raise(): void {
		Notify.success('Saved the settings');
		Notify.warning('The disk is almost full', { detail: '82% of 40 GB used' });
		Notify.error('Could not reach the server', {
			actions: [{ label: 'Retry', run: () => (state.retried += 1) }]
		});
	}

	async function job(): Promise<void> {
		await withNotification('Building the image', async (handle) => {
			handle.set({
				progress: 50,
				segments: [
					{ label: 'Fetch', progress: 1, tone: 'done' },
					{ label: 'Compile', progress: 0.5, tone: 'running' }
				]
			});
			await new Promise((resolve) => setTimeout(resolve, 150));
			state.built = true;
		});
	}
</script>

<div class="stage">
	<div class="flashes" data-part="inline">
		{#each ['info', 'success', 'warning', 'error'] as const as kind (kind)}
			<Flash {kind} dismiss={kind === state.dismissable ? () => (state.dismissed = kind) : undefined}>
				A {kind} message sits inline in a page.
			</Flash>
		{/each}
	</div>

	<div class="row" data-part="actions">
		<span data-part="raise"><Btn onclick={raise}>Raise three cards</Btn></span>
		<span data-part="job"><Btn onclick={job}>Run a job</Btn></span>
		<span class="hint" data-part="hint" use:tooltip={{ content: 'A hint from the kit tooltip', position: 'bottom' }}>Hover for a hint</span>
	</div>
</div>

<style lang="scss">
	.stage {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.flashes {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		max-width: 40rem;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
	}

	.hint {
		border-bottom: 1px dashed var(--text-secondary);
		cursor: default;
	}
</style>
