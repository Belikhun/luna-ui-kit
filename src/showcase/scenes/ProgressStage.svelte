<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { onMount } from 'svelte';
	import { Btn, Notifications, ProgressReporter, ProgressTree, progressFlash, type ProgressFlash } from '$lib';
	import { DEPLOY_STEPS, deployTree, type DeployTree, type ProgressState } from './progress.scene';

	let { state = $bindable() }: { state: ProgressState } = $props();

	// the reporters are live objects, not state: the page shows their snapshots
	let live: DeployTree = deployTree();
	let carded: DeployTree | null = null;
	let card: ProgressFlash | null = null;

	/** Frozen trees for the side-by-side: one mid-flight, one that failed. */
	const running = frozen(3);
	const failed = frozen(3, true);

	function frozen(upTo: number, fail = false): ReturnType<ProgressReporter['snapshot']> {
		const tree = deployTree();

		for (let index = 0; index < upTo; index++) {
			DEPLOY_STEPS[index]!(tree);
		}

		if (fail) {
			tree.push.error(tree.push.progress, 'registry refused the push');
		}

		return tree.root.snapshot();
	}

	function show(): void {
		state.tree = live.root.snapshot();
		state.rollup = Math.round(live.root.calculated * 100);
	}

	function advance(): void {
		DEPLOY_STEPS[state.at]?.(live);
		state.at += 1;

		if (state.at >= DEPLOY_STEPS.length) {
			state.job = 'done';
		}

		show();
	}

	function fail(): void {
		const node = [live.build, live.push, live.tag, live.check].find((step) => step.calculated < 1) ?? live.check;

		node.error(node.progress, 'it stopped here');
		state.job = 'failed';
		show();
	}

	function reset(): void {
		live = deployTree();
		state.at = 0;
		state.job = 'running';
		show();
	}

	function startCard(): void {
		Notifications.clear();
		carded = deployTree();
		card = progressFlash(carded.root, 'Deploying web');
		state.card = 'running';
		state.cardAt = 0;
	}

	function advanceCard(): void {
		if (!carded || !card) {
			return;
		}

		DEPLOY_STEPS[state.cardAt]?.(carded);
		state.cardAt += 1;

		if (state.cardAt >= DEPLOY_STEPS.length) {
			card.succeed({ message: 'Deployed web', detail: 'v1.4.0 answers on every machine' });
			state.card = 'done';
		}
	}

	function failCard(): void {
		card?.fail(new Error('The registry refused the push'));
		state.card = 'failed';
	}

	onMount(() => {
		show();

		// cards belong to the page, not the stage: a fresh stage starts clean
		Notifications.clear();

		return () => Notifications.clear();
	});
</script>

<div class="progress-stage">
	<h3>A live tree</h3>
	<div class="live" data-part="live">
		<div class="controls">
			<Btn variant="primary" icon="forwardStep" disabled={state.job !== 'running'} onclick={advance}>Advance</Btn>
			<Btn variant="danger" icon="circleXmark" disabled={state.job !== 'running'} onclick={fail}>Fail here</Btn>
			<Btn icon="rotateLeft" onclick={reset}>Reset</Btn>
			<span class="rollup" data-part="rollup">{state.rollup}%</span>
		</div>
		<ProgressTree root={state.tree} state={state.job} label="Deploy steps" />
	</div>

	<h3>Frozen trees</h3>
	<div class="frozen" data-part="frozen">
		<div data-part="tree-running">
			<ProgressTree root={running} state="running" label="Deploy, mid-flight" />
		</div>
		<div data-part="tree-failed">
			<ProgressTree root={failed} state="failed" label="Deploy, failed" />
		</div>
	</div>

	<h3>A flash card that follows a reporter</h3>
	<div class="controls" data-part="card">
		<Btn variant="primary" icon="rocket" disabled={state.card === 'running'} onclick={startCard}>Deploy web</Btn>
		<Btn icon="forwardStep" disabled={state.card !== 'running'} onclick={advanceCard}>Advance</Btn>
		<Btn variant="danger" icon="circleXmark" disabled={state.card !== 'running'} onclick={failCard}>Fail</Btn>
	</div>
</div>

<style lang="scss">
	.progress-stage {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	h3 {
		margin: 0.5rem 0 0;
		color: var(--text-heading);
		font-size: 0.9375rem;
	}

	.live,
	.frozen {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.rollup {
		margin-left: 0.5rem;
		color: var(--text-secondary);
		font-variant-numeric: tabular-nums;
	}
</style>
