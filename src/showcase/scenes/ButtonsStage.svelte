<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { Btn, ButtonGroup, SplitBtn, TriangleBackground, type ContextMenuItem } from '$lib';
	import type { ButtonsState } from './buttons.scene';

	let { state = $bindable() }: { state: ButtonsState } = $props();

	const VARIANTS = ['primary', 'normal', 'danger', 'link', 'icon', 'tool'] as const;
	const COLORS = ['pink', 'green', 'blue', 'yellow', 'red', 'purple', 'dark'];

	const menu: ContextMenuItem[] = [
		{ label: 'From a template', icon: 'copy', action: () => void (state.picked = 'template') },
		{ label: 'Import', icon: 'fileImport', action: () => void (state.picked = 'import') }
	];

	async function slow(): Promise<void> {
		state.clicks += 1;
		await new Promise((resolve) => setTimeout(resolve, state.asyncMs));
	}
</script>

<div class="stage">
	<h3>Variants</h3>
	<div class="row" data-part="variants">
		{#each VARIANTS as variant (variant)}
			<!-- an icon-only button gets no children at all: even an empty block
			     counts as text and keeps the gap beside the icon -->
			{#if variant === 'icon' || variant === 'tool'}
				<Btn {variant} icon="gear" label="Settings" disabled={state.disabled} loading={state.loading} onclick={() => (state.clicks += 1)} />
			{:else}
				<Btn {variant} icon="plus" disabled={state.disabled} loading={state.loading} onclick={() => (state.clicks += 1)}>{variant}</Btn>
			{/if}
		{/each}
	</div>

	<h3>Colours and sizes</h3>
	<div class="row" data-part="colors">
		{#each COLORS as color (color)}
			<Btn variant="primary" {color} disabled={state.disabled}>{color}</Btn>
		{/each}
		<Btn variant="primary" size="large" icon="arrowRight" iconAlign="right">Large</Btn>
		<Btn size="large">Large outline</Btn>
		<Btn variant="primary" triangles={false}>No triangles</Btn>
	</div>

	<h3>States</h3>
	<div class="row" data-part="states">
		<Btn pressed={state.pressed} onclick={() => (state.pressed = !state.pressed)} icon="filter">Pressed</Btn>
		<Btn href="#links" icon="link">Link</Btn>
		<Btn href="https://example.com" external icon="arrowUpRightFromSquare">External</Btn>
		<Btn title="Explains itself while disabled" disabled>With a reason</Btn>
		<Btn caret>Caret</Btn>
		<Btn variant="primary" onclick={slow}>Async</Btn>
		<Btn variant="danger" holdToConfirm={state.holdSeconds} onconfirm={() => (state.confirmed += 1)} icon="trash">Hold to delete</Btn>
	</div>

	<h3>Groups</h3>
	<div class="row" data-part="groups">
		<ButtonGroup label="Reload">
			<Btn icon="rotate">Reload</Btn>
			<Btn icon="arrowRotateRight" label="Hard reload" />
		</ButtonGroup>
		<ButtonGroup label="Transfer">
			<Btn variant="primary" triangles={false}>Import</Btn>
			<Btn variant="primary" triangles={false}>Export</Btn>
		</ButtonGroup>
		<SplitBtn label="Create" icon="plus" primary {menu} disabled={state.disabled} onclick={() => (state.picked = 'create')} />
		<SplitBtn label="Install" {menu} onclick={() => (state.picked = 'install')} />
	</div>

	<h3>Triangle field</h3>
	<div class="row" data-part="triangles">
		<div class="tile"><TriangleBackground color="primary" count={state.triangles} /></div>
		<div class="tile"><TriangleBackground color="blue" style="border" hoverable count={state.triangles} /></div>
		<div class="tile"><TriangleBackground color="dark" count={state.triangles} /></div>
	</div>
</div>

<style lang="scss">
	.stage {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
	}

	.tile {
		position: relative;
		width: 12rem;
		height: 6rem;
		border-radius: var(--radius-container);
		overflow: hidden;
	}
</style>
