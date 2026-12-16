<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { t } from '$lib';
	import type { TestRunner } from './framework/framework.svelte';

	/** The active group's steps and how each ended, with the message of a failure. */
	let { runner }: { runner: TestRunner } = $props();

	const broken = $derived(runner.group ? runner.brokenGroups[`${runner.sceneId}/${runner.group.id}`] : undefined);
</script>

<section class="log" aria-label={t('showcase.runner.steps')}>
	<h3>{t('showcase.runner.steps')}</h3>
	{#if broken}
		<p class="broken">{t('showcase.runner.broken', { message: broken })}</p>
	{/if}
	<ol>
		{#each runner.group?.steps ?? [] as step, index (index)}
			{@const result = runner.stepResult(runner.sceneId, runner.group!.id, index)}
			<li class="step {result.status}" data-status={result.status}>
				<span class="dot {result.status}" aria-hidden="true"></span>
				<span class="name">{step.name}</span>
				<span class="state">{t(`showcase.runner.status.${result.status}`)}</span>
				{#if result.message}
					<span class="message">{result.message}</span>
				{/if}
			</li>
		{/each}
	</ol>
	{#if runner.report}
		<p class="counts">{t('showcase.runner.counts', {
			passed: runner.report.passed,
			failed: runner.report.failed,
			skipped: runner.report.skipped,
			errored: runner.report.errored,
			broken: runner.report.broken
		})}</p>
	{/if}
</section>
