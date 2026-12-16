// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { Notifications, ProgressReporter, type ProgressSnapshot } from '$lib';
import { defineGroup, defineScene, type StepContext } from '../framework/types';
import ProgressStage from './ProgressStage.svelte';

/** What the progress stage renders from. */
export interface ProgressState {
	/** The live tree's latest snapshot */
	tree: ProgressSnapshot | null;
	/** The live tree's job state, as ProgressTree reads it */
	job: 'running' | 'done' | 'failed';
	/** How many scripted reports the live tree has had */
	at: number;
	/** The live tree's roll-up, as a percent */
	rollup: number;
	card: 'idle' | 'running' | 'done' | 'failed';
	/** How many scripted reports the card's tree has had */
	cardAt: number;
}

/** A deploy: Build, then Ship (push and tag), then a health check. */
export interface DeployTree {
	root: ProgressReporter;
	build: ProgressReporter;
	ship: ProgressReporter;
	push: ProgressReporter;
	tag: ProgressReporter;
	check: ProgressReporter;
}

/** A fresh deploy tree with nothing reported. */
export function deployTree(): DeployTree {
	const root = new ProgressReporter('Deploy');
	const build = root.child('Build');
	const ship = root.child('Ship', 2);
	const push = ship.child('Push image');
	const tag = ship.child('Tag release');
	const check = root.child('Health check');

	return { root, build, ship, push, tag, check };
}

/** The reports a deploy makes, in order; each Advance applies the next. */
export const DEPLOY_STEPS: ((tree: DeployTree) => void)[] = [
	(tree) => tree.build.info(0.5, 'compiling'),
	(tree) => tree.build.complete('built in 12 s'),
	(tree) => tree.push.info(0.4, 'layer 2 of 5'),
	(tree) => tree.push.complete('pushed'),
	(tree) => {
		tree.tag.complete('v1.4.0');
		tree.ship.complete();
	},
	(tree) => {
		tree.check.complete('answers');
		tree.root.complete('deployed');
	}
];

const state = (): ProgressState => ({ tree: null, job: 'running', at: 0, rollup: 0, card: 'idle', cardAt: 0 });

/** Each row of a tree as "Name:tone", in order. */
function rows(ctx: StepContext<ProgressState>, part: string): string[] {
	return ctx.findAll(`[data-part="${part}"] .row`).map((row) => `${row.querySelector('.name')?.textContent}:${row.dataset.tone}`);
}

/** The flash card in front, as the store holds it. */
function card(): (typeof Notifications.ordered)[number] | undefined {
	return Notifications.ordered[0];
}

/** Press a section's Advance button `times` times: the live tree's, or the card's. */
async function advance(ctx: StepContext<ProgressState>, part: 'live' | 'card', times: number): Promise<void> {
	const selector = part === 'live'
		? '[data-part="live"] .controls button'
		: '[data-part="card"] button';

	for (let index = 0; index < times; index++) {
		await ctx.click(ctx.findAll(selector)[part === 'live' ? 0 : 1]!);
	}
}

export default defineScene({
	id: 'progress',
	name: 'showcase.scene.progress',
	icon: 'listTree',
	covers: ['ProgressReporter', 'ProgressTree', 'progressFlash', 'Flashbar'],
	groups: [
		defineGroup({
			id: 'tree',
			name: 'A live tree',
			stage: ProgressStage,
			state,
			steps: [
				{
					name: 'every step waits at the start',
					run(ctx) {
						ctx.assertEqual('rows', ctx.findAll('[data-part="live"] [role="listitem"]').length, 6);
						ctx.assertEqual('rollup', ctx.state.rollup, 0);
						ctx.assertIs('named', ctx.find('[data-part="live"] [role="list"]').getAttribute('aria-label'));
					}
				},
				{
					name: 'a finished step ticks and its message shows',
					async run(ctx) {
						await advance(ctx, 'live', 2);
						ctx.assertEqual('build', rows(ctx, 'live')[1], 'Build:okay');
						ctx.assertEqual('message', ctx.find('[data-part="live"] .row[data-node="0.0"] .msg').textContent, 'built in 12 s');
						ctx.assertIs('rolled up', ctx.state.rollup > 0);
					}
				},
				{
					name: 'the roll-up only grows as steps report',
					async run(ctx) {
						const before = ctx.state.rollup;

						await advance(ctx, 'live', 1);
						ctx.assertIs('grew', ctx.state.rollup > before);
						ctx.assertEqual('shown', ctx.find('[data-part="rollup"]').textContent, `${ctx.state.rollup}%`);
					}
				},
				{
					name: 'a failure marks its step and idles the rest',
					async run(ctx) {
						await ctx.click(ctx.findAll('[data-part="live"] .controls button')[1]!);
						ctx.assertEqual('job', ctx.state.job, 'failed');
						ctx.assertEqual('rows', rows(ctx, 'live'), ['Deploy:idle', 'Build:okay', 'Ship:idle', 'Push image:error', 'Tag release:idle', 'Health check:idle']);
					}
				},
				{
					name: 'reset, then run to the end',
					async run(ctx) {
						await ctx.click(ctx.findAll('[data-part="live"] .controls button')[2]!);
						ctx.assertEqual('reset', ctx.state.rollup, 0);
						await advance(ctx, 'live', DEPLOY_STEPS.length);
						ctx.assertEqual('job', ctx.state.job, 'done');
						ctx.assertEqual('rollup', ctx.state.rollup, 100);
						ctx.assertIs('all ticked', rows(ctx, 'live').every((row) => row.endsWith(':okay')));
					}
				}
			]
		}),
		defineGroup({
			id: 'frozen',
			name: 'Frozen trees',
			stage: ProgressStage,
			state,
			steps: [
				{
					name: 'mid-flight: done steps tick, the rest are under way',
					run(ctx) {
						ctx.assertEqual('rows', rows(ctx, 'tree-running'), ['Deploy:running', 'Build:okay', 'Ship:running', 'Push image:running', 'Tag release:running', 'Health check:running']);
					}
				},
				{
					name: 'failed: the failing step is red, untouched steps are idle',
					run(ctx) {
						ctx.assertEqual('rows', rows(ctx, 'tree-failed'), ['Deploy:idle', 'Build:okay', 'Ship:idle', 'Push image:error', 'Tag release:idle', 'Health check:idle']);
						ctx.assertEqual('reason', ctx.find('[data-part="tree-failed"] .row[data-node="0.1.0"] .msg').textContent, 'registry refused the push');
					}
				},
				{
					name: 'deeper rows are indented, bars line up',
					run(ctx) {
						const glyphs = ctx.findAll('[data-part="tree-running"] .glyph');
						const bars = ctx.findAll('[data-part="tree-running"] .row').map((row) => Math.round(row.querySelector('.name')!.getBoundingClientRect().right));

						ctx.assertIs('indented', glyphs[3]!.getBoundingClientRect().left > glyphs[0]!.getBoundingClientRect().left);
						ctx.assertEqual('aligned', new Set(bars).size, 1);
					}
				}
			]
		}),
		defineGroup({
			id: 'card',
			name: 'A reporter on a flash card',
			stage: ProgressStage,
			state,
			steps: [
				{
					name: 'a deploy raises a loading card, one segment per task',
					async run(ctx) {
						await ctx.click(ctx.findAll('[data-part="card"] button')[0]!);
						ctx.assertEqual('level', card()?.level, 'loading');
						ctx.assertEqual('segments', card()?.segments?.map((segment) => segment.label), ['Build', 'Ship', 'Health check']);
						ctx.assertNotNull('drawn', document.querySelector('.flashbar .flash[data-level="loading"] .segbar'));
					}
				},
				{
					name: 'the card follows each report',
					async run(ctx) {
						await advance(ctx, 'card', 3);
						ctx.assertEqual('task line', card()?.detail, 'Push image: layer 2 of 5');
						ctx.assertEqual('tones', card()?.segments?.map((segment) => segment.tone), ['done', 'running', 'idle']);
						ctx.assertIs('percent', (card()?.progress ?? 0) > 0);
					}
				},
				{
					name: 'finishing settles the card green',
					async run(ctx) {
						await advance(ctx, 'card', DEPLOY_STEPS.length - 3);
						ctx.assertEqual('level', card()?.level, 'success');
						ctx.assertEqual('message', card()?.message, 'Deployed web');
						ctx.assertEqual('bar gone', card()?.segments, null);
					}
				},
				{
					name: 'a failure settles the card red with the reason',
					async run(ctx) {
						await ctx.click(ctx.findAll('[data-part="card"] button')[0]!);
						await advance(ctx, 'card', 2);
						await ctx.click(ctx.findAll('[data-part="card"] button')[2]!);
						ctx.assertEqual('level', card()?.level, 'error');
						ctx.assertEqual('reason', card()?.detail, 'The registry refused the push');
						ctx.assertNotNull('closeable', document.querySelector('.flashbar .flash[data-level="error"] .x'));
					}
				}
			]
		})
	]
});
