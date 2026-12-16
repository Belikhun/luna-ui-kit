<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { Btn, CellStack, DetailPanel, FormGrid, InfoGrid, OverviewBar, OverviewCell, PageHeader, Panel, ScreenLink, ScrollableContainer, Tabs, type InfoCell, type ScrollableController } from '$lib';
	import type { LayoutState } from './layout.scene';

	let { state: scene = $bindable() }: { state: LayoutState } = $props();
	let scroller: ScrollableController | null = $state(null);

	const lines = Array.from({ length: 40 }, (_, index) => `Line ${index + 1}`);
	const chips = Array.from({ length: 30 }, (_, index) => `chip-${index + 1}`);

	const tabs = [
		{ id: 'details', label: 'Details' },
		{ id: 'logs', label: 'Logs' },
		{ id: 'settings', label: 'Settings' }
	];

	const cells: InfoCell[] = [
		{ label: 'Name', value: 'web-01', style: 'heading' },
		{ label: 'Address', value: '10.1.2.3', copyable: true, style: 'mono' },
		{ label: 'Created', time: Date.UTC(2026, 10, 14, 7, 2) },
		{ label: 'Docs', value: 'Open', href: '#docs', leaves: true },
		{ label: 'Notes', value: 'A long note that spans the whole row of the grid.', colSpan: 'all' }
	];
</script>

<div class="stage">
	<div data-part="header">
		<PageHeader title="Items" count={12} info="Everything you run." description="Items in this account.">
			{#snippet actions()}
				<Btn icon="rotate" label="Refresh" variant="tool" />
				<Btn variant="primary" icon="plus">Create</Btn>
			{/snippet}
		</PageHeader>
	</div>

	<div data-part="tabs">
		<Tabs {tabs} bind:active={scene.tab} />
	</div>

	<Panel title="Summary" count={5} collapsible bind:open={scene.open} info="What this item is.">
		{#snippet actions()}
			<Btn icon="pen">Edit</Btn>
		{/snippet}
		<div data-part="info">
			<InfoGrid {cells} columns={[3, 2, 1]} />
		</div>
	</Panel>

	<Panel title="Form">
		<FormGrid cols={2}>
			<label class="field"><span class="lbl">First</span><input class="input" /></label>
			<label class="field"><span class="lbl">Second</span><input class="input" /></label>
		</FormGrid>
	</Panel>

	<div data-part="overview">
		<OverviewBar title="Overview" columns={4}>
			<OverviewCell label="Running">8</OverviewCell>
			<OverviewCell label="Disk" progress={62}>62%</OverviewCell>
			<OverviewCell
				label="States"
				segments={[
					{ key: 'ok', count: 6, color: 'var(--success)' },
					{ key: 'warn', count: 2, color: 'var(--warning)' }
				]}
			/>
			<OverviewCell label="Stack">
				<CellStack>
					{#snippet main()}web-01{/snippet}
					{#snippet sub()}10.1.2.3{/snippet}
				</CellStack>
			</OverviewCell>
		</OverviewBar>
	</div>

	<div class="row" data-part="links">
		<ScreenLink href="#items">Items</ScreenLink>
		<ScreenLink href="https://example.com" external>Elsewhere</ScreenLink>
		<Btn onclick={() => (scene.detail = true)}>Open details</Btn>
	</div>

	<div class="row" data-part="scroll">
		<div class="box">
			<ScrollableContainer class="fill" bind:controller={scroller}>
				{#each lines as line (line)}
					<p class="line">{line}</p>
				{/each}
			</ScrollableContainer>
		</div>
		<Btn onclick={() => scroller?.toBottom()}>To bottom</Btn>
		<Btn onclick={() => scroller?.toTop()}>To top</Btn>
	</div>

	<div class="strip" data-part="strip">
		<ScrollableContainer horizontal class="fill">
			<div class="chips">
				{#each chips as chip (chip)}
					<span class="chip">{chip}</span>
				{/each}
			</div>
		</ScrollableContainer>
	</div>

	{#if scene.detail}
		<DetailPanel title="web-01" subtitle="Item" bind:location={scene.location} onclose={() => (scene.detail = false)}>
			<p>Details of the selected item.</p>
		</DetailPanel>
	{/if}
</div>

<style lang="scss">
	.stage {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.box {
		display: flex;
		flex-direction: column;
		width: 16rem;
		height: 10rem;
		overflow: hidden;
		border: var(--hairline) solid var(--border-divider);
		border-radius: 0.5rem;
	}

	.strip {
		display: flex;
		width: 24rem;
		overflow: hidden;
	}

	.box > :global(.fill),
	.strip > :global(.fill) {
		flex: 1;
		min-width: 0;
		min-height: 0;
	}

	.line {
		margin: 0;
		padding: 0.25rem 0.75rem;
	}

	.chips {
		display: flex;
		gap: 0.5rem;
		width: max-content;
		padding-bottom: 0.75rem;
	}

	.chip {
		padding: 0.25rem 0.5rem;
		border-radius: 0.5rem;
		background: var(--bg-hover);
	}

	.row {
		display: flex;
		align-items: center;
		gap: 1rem;
	}
</style>
