<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { Btn, ConfirmModal, FormGrid, ImageViewer, InfoPopover, Modal, Wizard, WizardModal, type WizardStep } from '$lib';
	import type { DialogsState } from './dialogs.scene';

	let { state = $bindable() }: { state: DialogsState } = $props();

	const swatch = (color: string, label: string): string =>
		`data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="320" height="200" fill="${color}"/><text x="160" y="110" font-size="28" text-anchor="middle" fill="#fff" font-family="sans-serif">${label}</text></svg>`)}`;

	const images = [
		{ src: swatch('#3987e5', 'One'), alt: 'Blue swatch', name: 'one.svg' },
		{ src: swatch('#d95926', 'Two'), alt: 'Orange swatch', name: 'two.svg' }
	];

	const steps: WizardStep[] = $derived([
		{ id: 'name', label: 'Name', description: 'What to call it', blocked: state.name ? undefined : 'Give it a name first' },
		{ id: 'region', label: 'Region' },
		{ id: 'review', label: 'Review' }
	]);
</script>

<div class="stage">
	<div class="row" data-part="openers">
		<Btn onclick={() => (state.modal = true)}>Open modal</Btn>
		<Btn variant="danger" onclick={() => (state.confirm = true)}>Delete…</Btn>
		<Btn onclick={() => (state.wizard = true)}>Create in steps</Btn>
		<Btn onclick={() => (state.image = 0)}>View images</Btn>
		<InfoPopover detail={['Two health checks pass.', { state: 'warning', label: 'Disk', detail: '82% used' }]}>Healthy</InfoPopover>
	</div>

	<Modal title="A modal" bind:open={state.modal}>
		<FormGrid cols={1}>
			<label class="field"><span class="lbl">Name</span><input class="input" bind:value={state.name} /></label>
		</FormGrid>
		{#snippet footer()}
			<Btn onclick={() => (state.modal = false)}>Close</Btn>
		{/snippet}
	</Modal>

	<ConfirmModal
		bind:open={state.confirm}
		title="Delete this item?"
		lead="It goes for good."
		notes={['Its files are removed.', 'Its address stops answering.']}
		confirmLabel="Delete"
		danger
		onconfirm={() => (state.confirmed += 1)}
	/>

	<WizardModal
		bind:open={state.wizard}
		bind:step={state.wizardStep}
		title="Create an item"
		{steps}
		confirmLabel="Create"
		onconfirm={() => {
			state.created += 1;
			state.wizard = false;
		}}
	>
		{#snippet children(step)}
			{#if step.id === 'name'}
				<input class="input" aria-label="Item name" bind:value={state.name} />
			{:else}
				<p>{step.label}</p>
			{/if}
		{/snippet}
	</WizardModal>

	<ImageViewer {images} bind:index={state.image} />

	<div class="page" data-part="wizard">
		<Wizard title="Create a page" submitLabel="Create" {steps} bind:step={state.pageStep} onsubmit={() => (state.created += 1)}>
			{#snippet summary()}
				<span class="dim">{state.name || 'No name yet'}</span>
			{/snippet}
			<p>Step {state.pageStep + 1}</p>
		</Wizard>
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

	.page {
		border: var(--hairline) solid var(--border-divider);
		border-radius: var(--radius-container);
		padding: 1rem;
	}
</style>
