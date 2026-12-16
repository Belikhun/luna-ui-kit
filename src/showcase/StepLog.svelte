<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { tick } from 'svelte';
	import { ScrollableContainer, t, type ScrollableController } from '$lib';
	import type { TestRunner } from './framework/framework.svelte';
	import type { Report } from './framework/types';

	/**
	 * The scene's groups, each followed by its steps, as on the legacy page. A
	 * group's button runs that group; a step's button runs that step again on the
	 * stage as it stands. Every row carries a status line coloured by how it
	 * ended, a failed step shows why, and the list follows the step that runs.
	 */
	let { runner, onreport }: { runner: TestRunner; onreport?: (report: Report) => void } = $props();

	let scroller: ScrollableController | null = $state(null);
	let list: HTMLElement | undefined = $state();

	/** The step that is running, as `group/index`, or null. */
	const runningKey = $derived.by(() => {
		for (const group of runner.scene?.groups ?? []) {
			for (let index = 0; index < group.steps.length; index += 1) {
				if (runner.stepResult(runner.sceneId, group.id, index).status === 'running') {
					return `${group.id}/${index}`;
				}
			}
		}

		return null;
	});

	// the legacy list kept the running step in view; nearest keeps it from
	// jumping when the step is already on screen
	$effect(() => {
		const key = runningKey;

		if (!key || !scroller || !list) {
			return;
		}

		void tick().then(() => {
			const row = list?.querySelector<HTMLElement>(`[data-step="${CSS.escape(key)}"]`);

			if (row && scroller) {
				void scroller.scrollIntoView(row, { block: 'center', duration: 0.4 });
			}
		});
	});

	async function playGroup(index: number): Promise<void> {
		onreport?.(await runner.play(runner.sceneId, index));
	}
</script>

<section class="tests-steps" aria-label={t('showcase.runner.steps')}>
	<h2 class="title">{runner.scene ? t(runner.scene.name) : ''}</h2>

	<ScrollableContainer class="tests-steps-scroll" bind:controller={scroller}>
		<div class="inner" bind:this={list}>
			{#each runner.scene?.groups ?? [] as group, index (group.id)}
				{@const status = runner.groupStatus(runner.sceneId, group)}
				{@const broken = runner.brokenGroups[`${runner.sceneId}/${group.id}`]}
				<button
					type="button"
					class="tbtn group"
					class:active={index === runner.groupIndex}
					class:errored={status === 'broken'}
					aria-pressed={index === runner.groupIndex}
					disabled={runner.running}
					data-group={group.id}
					onclick={() => playGroup(index)}
				>
					<span class="text">
						<span class="id">{group.id}</span>
						<span class="name">{group.name}</span>
					</span>
				</button>

				{#if broken}
					<p class="broken">{t('showcase.runner.broken', { message: broken })}</p>
				{/if}

				{#each group.steps as step, stepIndex (stepIndex)}
					{@const result = runner.stepResult(runner.sceneId, group.id, stepIndex)}
					<button
						type="button"
						class="tests-step"
						disabled={runner.running}
						data-status={result.status}
						data-step="{group.id}/{stepIndex}"
						aria-label="{step.name}: {t(`showcase.runner.status.${result.status}`)}"
						onclick={() => runner.runStep(runner.sceneId, index, stepIndex)}
					>
						<span class="tests-line" aria-hidden="true"></span>
						<span class="name">{step.name}</span>
						{#if result.message}
							<span class="detail">{result.message}</span>
						{/if}
					</button>
				{/each}
			{/each}
		</div>
	</ScrollableContainer>
</section>
