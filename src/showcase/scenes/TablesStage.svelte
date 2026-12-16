<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { CopyValue, DataTable, PagingBar, ResourceIdValue, ResourceTable, StatusBadge, type Column, type ContextMenuItem, type TableFilterGroup } from '$lib';
	import type { Row, TablesState } from './tables.scene';

	let { state = $bindable() }: { state: TablesState } = $props();

	const columns: Column[] = [
		{ id: 'name', label: 'Name', sortable: true, width: 180 },
		{ id: 'state', label: 'State', sortable: true },
		{ id: 'size', label: 'Size', sortable: true, align: 'right' },
		{ id: 'region', label: 'Region', hidden: true }
	];

	const filters: TableFilterGroup<Row>[] = [
		{
			id: 'state',
			label: 'State',
			options: [
				{ value: 'any', label: 'Any state' },
				{ value: 'running', label: 'Running', match: (row) => row.state === 'running' },
				{ value: 'stopped', label: 'Stopped', match: (row) => row.state === 'stopped' }
			]
		}
	];

	function actions(row: Row): ContextMenuItem[] {
		return [{ label: `Open ${row.name}`, icon: 'arrowRight', action: () => void (state.opened = row.name) }];
	}
</script>

<div class="stage">
	<div data-part="data">
		<DataTable
			tableId="demo-data"
			{columns}
			rows={state.rows}
			getId={(row) => row.id}
			selectable="multi"
			bind:selected={state.selected}
			sortValue={(row, column) => (column === 'size' ? row.size : String(row[column as keyof Row]))}
			rowActions={actions}
			resourceId={(row) => `kit:item/${row.name}`}
			paging
			pageSize={5}
		>
			{#snippet cell(row, column)}
				{#if column === 'state'}
					<StatusBadge state={row.state} />
				{:else if column === 'size'}
					{row.size} MB
				{:else}
					{row[column as keyof Row]}
				{/if}
			{/snippet}
		</DataTable>
	</div>

	<div data-part="resource">
		<ResourceTable
			tableId="demo-resource"
			{columns}
			rows={state.rows}
			getId={(row) => row.id}
			{filters}
			bind:search={state.search}
			rowActions={actions}
			noun="items"
		>
			{#snippet cell(row, column)}
				{#if column === 'state'}
					<StatusBadge state={row.state} />
				{:else}
					{row[column as keyof Row]}
				{/if}
			{/snippet}
		</ResourceTable>
	</div>

	<div class="row" data-part="bits">
		<PagingBar bind:page={state.page} max={20} />
		<ResourceIdValue value={['kit:item/web-01', 'kit:item/web-02']} />
		<CopyValue value="sk-demo-123" mono chip />
	</div>
</div>

<style lang="scss">
	.stage {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1.5rem;
	}
</style>
