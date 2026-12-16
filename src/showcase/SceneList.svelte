<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { t } from '$lib';
	import type { TestRunner } from './framework/framework.svelte';

	/** The active scene's groups, each with the dot of its worst outcome; a click puts it on stage. */
	let { runner }: { runner: TestRunner } = $props();
</script>

<div class="groups" role="tablist" aria-label={t('showcase.runner.groups')}>
	{#each runner.scene?.groups ?? [] as group, index (group.id)}
		{@const status = runner.groupStatus(runner.sceneId, group)}
		<button
			type="button"
			role="tab"
			class="group"
			class:active={index === runner.groupIndex}
			aria-selected={index === runner.groupIndex}
			disabled={runner.running}
			data-group={group.id}
			onclick={() => runner.show(runner.sceneId, index)}
		>
			<span class="dot {status}" aria-label={t(`showcase.runner.status.${status}`)}></span>
			{group.name}
		</button>
	{/each}
</div>
