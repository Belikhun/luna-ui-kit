<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { resolve } from '$app/paths';
	import { Btn, Flash, Flashbar, LanguagePicker, ScrollableContainer, Slider, Toggle, TooltipHost, t } from '$lib';
	import type { TestRunner } from './framework/framework.svelte';
	import type { Report } from './framework/types';
	import { SCENES } from './scenes';
	import StepLog from './StepLog.svelte';
	import pkg from '../../package.json';

	/**
	 * The test page, as the legacy library's was: the scenes down the left, the
	 * run switches and the timeout across the top, and under them the scene's
	 * groups and steps beside the field the stage is mounted in. A group runs on
	 * a click, a step runs again on a click; autoplay carries a run on through
	 * the scene, and "next scene" on through the scenes after it.
	 */
	let { runner, onreport }: { runner: TestRunner; onreport?: (report: Report) => void } = $props();

	const home = resolve('/');

	/** Turning autoplay on plays the open scene, as the legacy switch did. */
	function setAutoplay(checked: boolean): void {
		runner.autoplay = checked;

		if (checked && !runner.running) {
			void runner.play(runner.sceneId, 0).then((report) => onreport?.(report));
		}
	}

	async function fullTest(): Promise<void> {
		onreport?.(await runner.run());
	}
</script>

<div class="tests">
	<nav class="tests-scenes" aria-label={t('showcase.runner.scenes')}>
		<a class="brand" href={home}>
			<b>{t('showcase.title')}</b>
			<span class="version">{pkg.version}</span>
		</a>

		<ScrollableContainer class="tests-scene-scroll">
			<div class="scene-list">
				{#each SCENES as scene (scene.id)}
					<a
						class="tbtn scene"
						class:active={scene.id === runner.sceneId}
						class:errored={runner.sceneStatus(scene) === 'broken'}
						class:locked={runner.running}
						href="{home}?scene={scene.id}"
						aria-current={scene.id === runner.sceneId ? 'page' : undefined}
						aria-disabled={runner.running}
						data-scene={scene.id}
					>
						<span class="text">
							<span class="id">{scene.id}</span>
							<span class="name">{t(scene.name)}</span>
						</span>
					</a>
				{/each}
			</div>
		</ScrollableContainer>

		<div class="lang">
			<LanguagePicker />
		</div>
	</nav>

	<section class="tests-viewer">
		<header class="tests-controls">
			<span class="switch">
				<Toggle id="tests-autoplay" checked={runner.autoplay} label={t('showcase.runner.autoplay')} onchange={setAutoplay} />
				<label for="tests-autoplay">{t('showcase.runner.autoplay')}</label>
			</span>
			<span class="switch">
				<Toggle id="tests-next" checked={runner.autoNextScene} label={t('showcase.runner.autoNextScene')} onchange={(checked) => (runner.autoNextScene = checked)} />
				<label for="tests-next">{t('showcase.runner.autoNextScene')}</label>
			</span>
			<Btn icon="forward" disabled={runner.running} onclick={fullTest}>{t('showcase.runner.fullTest')}</Btn>
			<span class="timeout">
				<Slider
					label={t('showcase.runner.timeout')}
					min={0}
					max={5000}
					step={100}
					bind:value={runner.delay}
					format={(ms) => `${ms} ms`}
					width="100%"
				/>
			</span>

			{#if runner.report}
				<span class="counts">{t('showcase.runner.counts', {
					passed: runner.report.passed,
					failed: runner.report.failed,
					skipped: runner.report.skipped,
					errored: runner.report.errored,
					broken: runner.report.broken
				})}</span>
			{/if}
		</header>

		<div class="tests-panel">
			<StepLog {runner} {onreport} />

			<div class="tests-field-frame">
				<ScrollableContainer class="tests-field-scroll">
					<div class="tests-field" bind:this={runner.field} data-scene={runner.sceneId} data-group={runner.group?.id}>
						<Flashbar />
						{#key runner.mountKey}
							<svelte:boundary onerror={(error) => runner.stageFailed(error)}>
								{#if runner.group && runner.groupState !== null}
									{@const Stage = runner.group.stage}
									<Stage bind:state={() => runner.groupState, (next) => (runner.groupState = next)} />
								{/if}

								{#snippet failed(error)}
									<Flash kind="error">{t('showcase.runner.broken', { message: String(error) })}</Flash>
								{/snippet}
							</svelte:boundary>
						{/key}
					</div>
				</ScrollableContainer>
			</div>
		</div>
	</section>
</div>

<TooltipHost />
