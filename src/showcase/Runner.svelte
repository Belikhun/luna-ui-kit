<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { Btn, Flash, PageHeader, Select, Toggle, t } from '$lib';
	import type { TestRunner } from './framework/framework.svelte';
	import SceneList from './SceneList.svelte';
	import StepLog from './StepLog.svelte';

	/**
	 * The showcase page: the active scene's groups, its stage, and the step
	 * log, with the controls to run a group, the scene or everything.
	 */
	let { runner }: { runner: TestRunner } = $props();

	const DELAYS = [0, 100, 250, 500, 1000, 2000];

	const delayOptions = $derived(DELAYS.map((ms) => ({ value: String(ms), label: `${ms} ms` })));

	async function runGroup(): Promise<void> {
		await runner.runGroup(runner.sceneId, runner.groupIndex, []);
	}

	async function runScene(): Promise<void> {
		await runner.run(runner.sceneId);
	}

	async function runAll(): Promise<void> {
		await runner.run();
	}

	function reset(): void {
		runner.results = {};
		runner.brokenGroups = {};
		runner.report = null;
		void runner.show(runner.sceneId, runner.groupIndex);
	}
</script>

<div class="runner">
	<PageHeader title={runner.scene ? t(runner.scene.name) : ''}>
		{#snippet actions()}
			<Btn icon="rotateLeft" disabled={runner.running} onclick={reset}>{t('showcase.runner.reset')}</Btn>
			<Btn icon="play" disabled={runner.running} onclick={runGroup}>{t('showcase.runner.step')}</Btn>
			<Btn icon="forward" disabled={runner.running} onclick={runAll}>{t('showcase.runner.playAll')}</Btn>
			<Btn variant="primary" icon="play" disabled={runner.running} onclick={runScene}>{t('showcase.runner.play')}</Btn>
		{/snippet}
	</PageHeader>

	<div class="toolbar">
		<Toggle checked={runner.autoplay} label={t('showcase.runner.autoplay')} onchange={(checked) => (runner.autoplay = checked)} />
		<Select
			label={t('showcase.runner.delay')}
			value={String(runner.delay)}
			options={delayOptions}
			width="8rem"
			onchange={(value) => (runner.delay = Number(value))}
		/>
	</div>

	<SceneList {runner} />

	<div class="board">
		<div class="field" bind:this={runner.field} data-scene={runner.sceneId} data-group={runner.group?.id}>
			{#key runner.mountKey}
				<svelte:boundary onerror={(error) => runner.stageFailed(error)}>
					{#if runner.group && runner.groupState !== null}
						{@const Stage = runner.group.stage}
						<Stage state={runner.groupState} />
					{/if}

					{#snippet failed(error)}
						<Flash kind="error">{t('showcase.runner.broken', { message: String(error) })}</Flash>
					{/snippet}
				</svelte:boundary>
			{/key}
		</div>

		<StepLog {runner} />
	</div>
</div>
