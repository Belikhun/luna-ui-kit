<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import {
		CalendarGraph,
		ChartPanel,
		DistributionBar,
		MiniBars,
		MiniSpark,
		RankedList,
		SeriesTable,
		StackedBars,
		StatGrid,
		StatTile,
		TimeSeriesChart,
		type Series
	} from '$lib';
	import { calendarPoints, series } from './fake';
	import type { ChartsState } from './charts.scene';

	let { state = $bindable() }: { state: ChartsState } = $props();

	const cpu: Series = series('cpu', 'percent', 1, 40, 25);
	const memory: Series = series('memory', 'percent', 2, 60, 10);
	const requests: Series = series('requests', 'count', 3, 120, 80);
	const errors: Series = series('errors', 'count', 4, 8, 6);
	const styles = { cpu: { label: 'CPU' }, memory: { label: 'Memory' }, requests: { label: 'Requests' }, errors: { label: 'Errors', color: 'var(--error)' } };
	const points = calendarPoints(5);
	const rows = [
		{ key: '/api/items', count: 940, mono: true },
		{ key: '/api/users', count: 610, mono: true },
		{ key: '/', count: 380, mono: true },
		{ key: '/login', count: 120, mono: true },
		{ key: '/settings/profile', count: 64, mono: true },
		{ key: '/health', count: 12, mono: true }
	];
</script>

<div class="stage">
	<StatGrid title="Overview">
		<StatTile label="Requests" value={state.requests} unit="count" delta={{ value: 12, unit: 'percent', good: 'up' }} spark={requests} />
		<StatTile label="Error rate" value={2.4} unit="percent" delta={{ value: 0.6, unit: 'points', good: 'down' }} tone="warning" />
		<StatTile label="Disk" value={71} unit="percent" progress={71} />
		<StatTile label="Latency" value={null} unit="ms" loading />
	</StatGrid>

	<div data-part="panel">
		<ChartPanel title="Usage" status={state.status} onretry={() => (state.status = 'ready')} error="The source did not answer">
			<TimeSeriesChart series={[cpu, memory]} {styles} label="Usage" mode="area" threshold={{ value: 80, label: 'Limit' }} />
			{#snippet table()}
				<SeriesTable series={[cpu, memory]} {styles} />
			{/snippet}
		</ChartPanel>
	</div>

	<ChartPanel title="Traffic">
		<StackedBars series={[requests, errors]} {styles} label="Traffic" />
	</ChartPanel>

	<div class="row" data-part="mini">
		<MiniSpark series={cpu} label="CPU" width={120} height={28} />
		<MiniSpark series={memory} label="Memory" width={120} height={28} tone="warning" />
		<MiniBars values={[3, 5, 2, 8, null, 6, 9, 4]} alerts={[null, null, null, 1, null, null, 2, null]} label="Runs" width={120} height={28} />
	</div>

	<div data-part="distribution">
		<DistributionBar
			segments={[
				{ key: 'running', label: 'Running', count: 7, color: 'var(--success)' },
				{ key: 'stopped', label: 'Stopped', count: 2, color: 'var(--text-secondary)' },
				{ key: 'failed', label: 'Failed', count: 1, color: 'var(--error)' }
			]}
		/>
	</div>

	<div class="ranked" data-part="ranked">
		<RankedList {rows} label="Top paths" unit="count" limit={4} onselect={(row) => (state.selected = row.key)} nameHeader="Path" valueHeader="Requests" />
	</div>

	<div data-part="calendar">
		<CalendarGraph {points} legend />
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
		align-items: center;
		gap: 1.5rem;
	}

	.ranked {
		max-width: 30rem;
	}
</style>
