<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { tick } from 'svelte';
	import { Icon, ScrollableContainer, t, type ScrollableController } from '$lib';
	import type { TestRunner } from './framework/framework.svelte';
	import type { GroupDef, Report } from './framework/types';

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

	/** How many of a group's steps passed, out of all of them; null before any ran. */
	function progress(group: GroupDef<unknown>): string | null {
		let passed = 0;
		let ran = false;

		for (let index = 0; index < group.steps.length; index += 1) {
			const status = runner.stepResult(runner.sceneId, group.id, index).status;

			passed += status === 'passed' ? 1 : 0;
			ran ||= status !== 'ready';
		}

		return ran
			? `${passed}/${group.steps.length}`
			: null;
	}
</script>

<section class="tests-steps" aria-label={t('showcase.runner.steps')}>
	<h2 class="title">{runner.scene ? t(runner.scene.name) : ''}</h2>

	<ScrollableContainer class="tests-steps-scroll" bind:controller={scroller}>
		<div class="inner" bind:this={list}>
			{#each runner.scene?.groups ?? [] as group, index (group.id)}
				{@const status = runner.groupStatus(runner.sceneId, group)}
				{@const broken = runner.brokenGroups[`${runner.sceneId}/${group.id}`]}
				{@const done = progress(group)}
				{@const groupPulse = runner.pulse(`${runner.sceneId}/${group.id}`)}
				<button
					type="button"
					class="tbtn group"
					class:active={index === runner.groupIndex}
					class:errored={status === 'broken'}
					aria-pressed={index === runner.groupIndex}
					disabled={runner.running}
					data-group={group.id}
					data-status={status}
					onclick={() => playGroup(index)}
				>
					{#key groupPulse}
						{#if groupPulse > 0}
							<span class="tests-flash" aria-hidden="true"></span>
						{/if}
					{/key}
					<span class="text">
						<span class="id">{group.id}</span>
						<span class="name">{group.name}</span>
					</span>
					<span class="play" aria-hidden="true"><Icon name="play" size="0.75rem" /></span>
					{#if done}
						<span class="count">{done}</span>
					{/if}
				</button>

				{#if broken}
					<p class="broken">{t('showcase.runner.broken', { message: broken })}</p>
				{/if}

				{#each group.steps as step, stepIndex (stepIndex)}
					{@const result = runner.stepResult(runner.sceneId, group.id, stepIndex)}
					{@const stepPulse = runner.pulse(`${runner.sceneId}/${group.id}/${stepIndex}`)}
					<button
						type="button"
						class="tests-step"
						disabled={runner.running}
						data-status={result.status}
						data-step="{group.id}/{stepIndex}"
						aria-label="{index + 1}.{stepIndex + 1} {step.name}: {t(`showcase.runner.status.${result.status}`)}"
						onclick={() => runner.runStep(runner.sceneId, index, stepIndex)}
					>
						{#key stepPulse}
							{#if stepPulse > 0}
								<span class="tests-flash" aria-hidden="true"></span>
							{/if}
						{/key}
						<span class="tests-line" aria-hidden="true"></span>
						<span class="head">
							<span class="num">{index + 1}.{stepIndex + 1}</span>
							<span class="name">{step.name}</span>
						</span>
						<span class="meta">
							<span class="state">{t(`showcase.runner.status.${result.status}`)}</span>
							{#if result.ms > 0}
								<span><Icon name="stopwatch" size="0.75rem" />{t('showcase.runner.ms', { ms: result.ms })}</span>
							{/if}
							{#if result.checks}
								<span><Icon name="listCheck" size="0.75rem" />{t('showcase.runner.checks', { count: result.checks })}</span>
							{/if}
							{#if step.trusted}
								<span class="tag"><Icon name="hand" size="0.75rem" />{t('showcase.runner.realInput')}</span>
							{/if}
						</span>
						{#if result.message && !(step.trusted && result.status === 'skipped')}
							<span class="detail">{result.message}</span>
						{/if}
					</button>
				{/each}
			{/each}
		</div>
	</ScrollableContainer>
</section>
