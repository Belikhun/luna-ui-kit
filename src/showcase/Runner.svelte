<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { resolve } from '$app/paths';
	import { Btn, Flash, Flashbar, Icon, LanguagePicker, ScrollableContainer, Slider, Toggle, TooltipHost, t } from '$lib';
	import type { TestRunner } from './framework/framework.svelte';
	import type { Report, SceneDef } from './framework/types';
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

	/** How many of the scene's steps passed, out of all of them; null before any ran. */
	function progress(scene: SceneDef): string | null {
		let total = 0;
		let passed = 0;
		let ran = false;

		for (const group of scene.groups) {
			for (let index = 0; index < group.steps.length; index += 1) {
				const status = runner.stepResult(scene.id, group.id, index).status;

				total += 1;
				passed += status === 'passed' ? 1 : 0;
				ran ||= status !== 'ready';
			}
		}

		return ran
			? `${passed}/${total}`
			: null;
	}

	/** A figure on the control bar: how many steps ended one way. */
	interface Figure {
		status: 'passed' | 'failed' | 'skipped' | 'errored' | 'broken';
		icon: string;
		count: number;
	}

	/**
	 * Where every step on the page stands, counted as the results come in, so
	 * the bar keeps up with a run and with a single step run again.
	 */
	const tally = $derived.by(() => {
		const counts = { passed: 0, failed: 0, skipped: 0, errored: 0, broken: Object.keys(runner.brokenGroups).length };
		let total = 0;
		let ran = 0;

		for (const scene of SCENES) {
			for (const group of scene.groups) {
				for (let index = 0; index < group.steps.length; index += 1) {
					const status = runner.stepResult(scene.id, group.id, index).status;

					total += 1;

					if (status !== 'ready' && status !== 'running') {
						counts[status] += 1;
						ran += 1;
					}
				}
			}
		}

		const figures: Figure[] = [
			{ status: 'passed', icon: 'circleCheck', count: counts.passed },
			{ status: 'failed', icon: 'circleXmark', count: counts.failed },
			{ status: 'skipped', icon: 'forwardStep', count: counts.skipped }
		];

		// these two are rare: they only take room when there is something to say
		if (counts.errored > 0) {
			figures.push({ status: 'errored', icon: 'bug', count: counts.errored });
		}

		if (counts.broken > 0) {
			figures.push({ status: 'broken', icon: 'triangleExclamation', count: counts.broken });
		}

		return { counts, figures, total, ran };
	});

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
					{@const status = runner.sceneStatus(scene)}
					{@const done = progress(scene)}
					<a
						class="tbtn scene"
						class:active={scene.id === runner.sceneId}
						class:locked={runner.running}
						href="{home}?scene={scene.id}"
						aria-current={scene.id === runner.sceneId ? 'page' : undefined}
						aria-disabled={runner.running}
						data-scene={scene.id}
						data-status={status}
					>
						<span class="tests-line" aria-hidden="true"></span>
						<Icon name={scene.icon} size="1rem" />
						<span class="text">
							<span class="name">{t(scene.name)}</span>
							<span class="id">{scene.id} · {t(`showcase.runner.status.${status}`)}</span>
						</span>
						{#if done}
							<span class="count">{done}</span>
						{/if}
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
			<div class="bar">
				<div class="part options">
					<span class="switch">
						<Toggle id="tests-autoplay" checked={runner.autoplay} label={t('showcase.runner.autoplay')} onchange={setAutoplay} />
						<label for="tests-autoplay">{t('showcase.runner.autoplay')}</label>
					</span>
					<span class="switch">
						<Toggle id="tests-next" checked={runner.autoNextScene} label={t('showcase.runner.autoNextScene')} onchange={(checked) => (runner.autoNextScene = checked)} />
						<label for="tests-next">{t('showcase.runner.autoNextScene')}</label>
					</span>
				</div>

				<div class="part run">
					<Btn icon="forward" disabled={runner.running} onclick={fullTest}>{t('showcase.runner.fullTest')}</Btn>
				</div>

				<div class="part timeout">
					<Slider
						label={t('showcase.runner.timeout')}
						min={0}
						max={5000}
						step={100}
						bind:value={runner.delay}
						format={(ms) => `${ms} ms`}
						width="100%"
					/>
				</div>

				<div
					class="part tally"
					class:running={runner.running}
					role="group"
					aria-label={t('showcase.runner.counts', tally.counts)}
				>
					<span class="ran" aria-hidden="true">
						<b>{tally.ran}</b>/{tally.total}
					</span>

					{#each tally.figures as figure (figure.status)}
						<span class="figure" class:none={figure.count === 0} data-status={figure.status} aria-hidden="true">
							<Icon name={figure.icon} size="0.875rem" />
							<b>{figure.count}</b>
							<span class="what">{t(`showcase.runner.status.${figure.status}`)}</span>
						</span>
					{/each}
				</div>
			</div>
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
