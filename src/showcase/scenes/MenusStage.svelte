<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { ContextMenu, Dropdown, type ContextMenuItem, type MenuItem } from '$lib';
	import type { MenusState } from './menus.scene';

	// named `scene` here: a prop called `state` beside the `$state` rune reads as a store
	let { state: scene = $bindable() }: { state: MenusState } = $props();

	let menu: ContextMenu | undefined = $state();

	const items: MenuItem[] = [
		{ label: 'Start', icon: 'play', action: () => void (scene.ran = 'start') },
		{ label: 'Stop', icon: 'stop', action: () => void (scene.ran = 'stop') },
		{ divider: true, label: '' },
		{ label: 'Delete', icon: 'trash', danger: true, action: () => void (scene.ran = 'delete') },
		{ label: 'Archive', icon: 'boxArchive', disabled: true, hint: 'Stop it first' }
	];

	const context: ContextMenuItem[] = [
		{ label: 'Open', icon: 'arrowUpRightFromSquare', shortcut: 'Enter', action: () => void (scene.ran = 'open') },
		{ label: 'Copy', icon: 'copy', shortcut: 'mod+c', action: () => void (scene.ran = 'copy') },
		{
			label: 'Move to',
			icon: 'folder',
			submenu: [
				{ label: 'Archive', icon: 'boxArchive', action: () => void (scene.ran = 'archive') },
				{ label: 'Trash', icon: 'trash', action: () => void (scene.ran = 'trash') }
			]
		},
		{ separator: true },
		{ label: 'Remove', icon: 'trash', color: 'danger', action: () => void (scene.ran = 'remove') }
	];

	function open(event: MouseEvent): void {
		event.preventDefault();
		void menu?.openAt(event.clientX, event.clientY);
	}
</script>

<div class="stage">
	<div class="row" data-part="dropdowns">
		<Dropdown label="Actions" {items} />
		<Dropdown label="Primary" primary {items} />
		<Dropdown label="Disabled" disabled title="Nothing selected" {items} />
	</div>

	<button type="button" class="area" data-part="context" oncontextmenu={open} onclick={open}>
		Right-click or click here
	</button>
	<ContextMenu bind:this={menu} items={context} header="Item" />
</div>

<style lang="scss">
	.stage {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.row {
		display: flex;
		gap: 1rem;
	}

	.area {
		@include bare-button;

		display: grid;
		place-items: center;
		height: 8rem;
		border: var(--border-control) dashed var(--border);
		border-radius: var(--radius-container);
		color: var(--text-secondary);

		&:focus-visible {
			@include focus-ring;
		}
	}
</style>
