<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { Checkbox, LanguagePicker, Slider, MultiSelect, OrderableList, SearchInput, SegmentedControl, Select, Toggle } from '$lib';
	import type { InputsState } from './inputs.scene';

	let { state = $bindable() }: { state: InputsState } = $props();

	const regions = [
		{ value: 'hn', label: 'Hà Nội' },
		{ value: 'hcm', label: 'Hồ Chí Minh' },
		{ value: 'dn', label: 'Đà Nẵng' },
		{ value: 'sg', label: 'Singapore', disabled: true }
	];

	const views = [
		{ id: 'list', label: 'List', icon: 'list' },
		{ id: 'grid', label: 'Grid', icon: 'grid2' },
		{ id: 'chart', label: 'Chart', icon: 'chartLine', badge: 3 }
	];
</script>

<div class="stage">
	<div class="row" data-part="checks">
		<Checkbox checked={state.checked} label="Accept" onchange={(checked) => (state.checked = checked)} />
		<Checkbox indeterminate label="Some" />
		<Checkbox shape="radio" checked label="Radio" />
		<Checkbox disabled label="Disabled" />
		<Toggle checked={state.toggled} label="Auto restart" onchange={(checked) => (state.toggled = checked)} />
		<Toggle disabled label="Locked" />
	</div>

	<div class="row" data-part="slider">
		<Slider label="Delay" min={100} max={5000} step={100} bind:value={state.level} format={(ms) => `${ms} ms`} />
	</div>

	<div class="row" data-part="slider-scale">
		<Slider label="View distance" showLabel={false} min={3} max={32} bind:value={state.distance} format={(chunks) => `${chunks} chunks`} ticks ends width="24rem" />
		<Slider label="Heap" min={512} max={16384} step={256} value={4096} format={(mb) => `${(mb / 1024).toFixed(1)} GB`} ticks ends disabled />
	</div>

	<div class="row" data-part="search">
		<SearchInput bind:value={state.query} placeholder="Find resources" width="18rem" onenter={() => (state.entered += 1)} />
		<SegmentedControl options={views} value={state.view} label="View" onchange={(id) => (state.view = id)} />
		<SegmentedControl options={views} value={state.view} label="View, compact" compact size="small" onchange={(id) => (state.view = id)} />
	</div>

	<div class="row" data-part="selects">
		<Select label="Region" bind:value={state.region} options={regions} width="12rem" />
		<Select label="Searchable" bind:value={state.region} options={regions} searchable width="12rem" />
		<MultiSelect label="Regions" bind:value={state.regions} options={regions} width="14rem" />
		<LanguagePicker placement="bottom" />
	</div>

	<div data-part="orderable">
		<OrderableList bind:items={state.order} key={(item) => item} label={(item) => item}>
			{#snippet item(entry)}
				<span class="entry">{entry}</span>
			{/snippet}
		</OrderableList>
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
		gap: 1rem;
	}

	.entry {
		padding: 0.25rem 0.5rem;
	}
</style>
