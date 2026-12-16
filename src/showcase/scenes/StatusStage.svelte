<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script module lang="ts">
	import { addStrings, registerStatusTones } from '$lib';

	// an app's own state word, taught to the kit the way a console would
	registerStatusTones({ sleeping: { color: 'var(--chart-7)', icon: 'clock' } });
	addStrings('en', { kit: { status: { sleeping: 'Sleeping' } } });
	addStrings('vi', { kit: { status: { sleeping: 'Đang ngủ' } } });
</script>

<script lang="ts">
	import { DateTime, Icon, ProgressBar, RefreshControl, ShellGlyph, Spinner, StatusBadge, STATE_STYLES } from '$lib';
	import type { StatusState } from './status.scene';

	let { state = $bindable() }: { state: StatusState } = $props();

	const tones = Object.keys(STATE_STYLES);

	async function refresh(): Promise<void> {
		state.refreshed += 1;
		await new Promise((resolve) => setTimeout(resolve, 100));
		state.updated = Date.now();
	}
</script>

<div class="stage">
	<div class="badges" data-part="badges">
		{#each tones as tone (tone)}
			<StatusBadge state={tone} />
		{/each}
		<StatusBadge state="running" label="Two checks" detail={['Ping answers', { state: 'warning', label: 'Disk', detail: '82% used' }]} />
	</div>

	<div class="bars" data-part="bars">
		<ProgressBar value={state.progress} left="Upload" right="{state.progress}%" />
		<ProgressBar value={82} color="auto" warningZone={80} left="Disk" />
		<ProgressBar value={40} compact width="12rem" right="40%" />
		<ProgressBar value={3} max={5} segmented left="Steps" />
	</div>

	<div class="row" data-part="misc">
		<Spinner />
		<Spinner size="1.5rem" color="var(--link)" />
		<Icon name="server" />
		<Icon name="rotate" spin />
		<Icon name="heart" style="solid" color="var(--error)" size="1.25rem" />
		<ShellGlyph size="1rem" />
		<DateTime at={state.at} />
		<DateTime at={null} empty="never" />
		<RefreshControl onrefresh={refresh} lastUpdated={state.updated} storageKey="showcase" />
	</div>
</div>

<style lang="scss">
	.stage {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.badges {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
		gap: 0.5rem 1rem;
	}

	.bars {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		max-width: 30rem;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1.25rem;
	}
</style>
