// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { afterEach, describe, expect, test } from 'bun:test';
import { Notifications } from '../../src/lib/notifications.svelte';
import {
	activeStep,
	applyProgress,
	flattenProgress,
	progressFlash,
	progressSegments,
	ProgressReporter,
	type ProgressUpdate
} from '../../src/lib/progress';

afterEach(() => {
	Notifications.clear();
});

/** A deploy-shaped tree: a root with three tasks, the middle one with two steps. */
function deploy(): { root: ProgressReporter; build: ProgressReporter; ship: ProgressReporter; push: ProgressReporter; tag: ProgressReporter; check: ProgressReporter } {
	const root = new ProgressReporter('Deploy');
	const build = root.child('Build');
	const ship = root.child('Ship');
	const push = ship.child('Push image');
	const tag = ship.child('Tag release');
	const check = root.child('Health check');

	return { root, build, ship, push, tag, check };
}

describe('ProgressReporter', () => {
	test('ids are paths and levels are depths', () => {
		const { root, ship, tag } = deploy();

		expect(root.id).toBe('0');
		expect(root.level).toBe(1);
		expect(ship.id).toBe('0.1');
		expect(tag.id).toBe('0.1.1');
		expect(tag.level).toBe(3);
	});

	test('a report clamps to [0, 1]', () => {
		const node = new ProgressReporter('step');

		node.info(1.7);
		expect(node.progress).toBe(1);
		node.info(-2);
		expect(node.progress).toBe(0);
	});

	test('a parent rolls up its own progress and its children, by weight', () => {
		const root = new ProgressReporter('root');
		const light = root.child('light', 1);
		root.child('heavy', 3);

		light.complete();

		// children: 1 * (1/4) = 0.25, blended with own 0 at the default 0.1 own weight
		expect(root.calculated).toBeCloseTo(0.25 * 0.9);
	});

	test('an expected count holds back the share of children not made yet', () => {
		const root = new ProgressReporter('root').expect(4).weighOwn(0);
		const first = root.child('first');

		first.complete();
		expect(root.calculated).toBeCloseTo(0.25);
	});

	test('every child done reads as exactly done, despite float weights', () => {
		const root = new ProgressReporter('root').weighOwn(0);
		const children = [root.child('a', 1), root.child('b', 6), root.child('c', 2)];

		for (const child of children) {
			child.complete();
		}

		expect(root.calculated).toBe(1);
		expect(root.snapshot().done).toBe(true);
	});

	test('the roll-up never moves backwards', () => {
		const root = new ProgressReporter('root').weighOwn(0);
		const step = root.child('step');

		step.info(0.8);
		const high = root.calculated;
		step.info(0.2);
		expect(root.calculated).toBe(high);
	});

	test('reports bubble to the root, parent first', () => {
		const { root, ship, push } = deploy();
		const heard: string[] = [];

		root.onUpdate((update: ProgressUpdate) => heard.push(`root:${update.id}:${update.status}`));
		ship.onUpdate((update: ProgressUpdate) => heard.push(`ship:${update.id}`));
		push.warn(0.5, 'slow registry');

		expect(heard).toEqual(['root:0.1.0:warn', 'ship:0.1.0']);
		expect(root.updates).toBe(1);
	});

	test('a listener sees its own roll-up and the source node', () => {
		const { root, build } = deploy();
		let last: ProgressUpdate | null = null;

		root.onUpdate((update) => (last = update));
		build.complete('built');

		expect(last!.name).toBe('Build');
		expect(last!.message).toBe('built');
		expect(last!.sourceProgress).toBe(1);
		expect(last!.progress).toBeCloseTo(root.calculated);
	});

	test('task reports before and after, and its failure before the throw', async () => {
		const node = new ProgressReporter('step');
		const seen: string[] = [];

		node.onUpdate((update) => seen.push(`${update.status}:${update.message}`));

		const result = await node.task({ start: 'Copying', done: 'Copied', progress: 0.5 }, async () => 42);
		expect(result).toBe(42);
		expect(node.progress).toBe(0.5);

		await expect(node.task({ start: 'Linking', failed: 'Could not link' }, async () => {
			throw new Error('boom');
		})).rejects.toThrow('boom');

		expect(seen).toEqual(['info:Copying', 'okay:Copied', 'info:Linking', 'error:Could not link']);
		expect(node.status).toBe('error');
	});

	test('settle finishes a step whose children will never report', () => {
		const root = new ProgressReporter('root');
		root.child('never');

		root.settle();
		expect(root.calculated).toBe(1);
		expect(root.snapshot().done).toBe(true);
	});

	test('a snapshot is plain data, message only when set', () => {
		const { root, build } = deploy();

		build.info(0.5, 'compiling');

		const snapshot = root.snapshot();
		expect(JSON.parse(JSON.stringify(snapshot))).toEqual(snapshot);
		expect(snapshot.children[0]!.message).toBe('compiling');
		expect('message' in snapshot).toBe(false);
		expect(snapshot.children[1]!.children.length).toBe(2);
	});
});

describe('progress helpers', () => {
	test('flatten lists every node depth first', () => {
		const { root } = deploy();

		expect(flattenProgress(root.snapshot()).map((node) => node.name)).toEqual(['Deploy', 'Build', 'Ship', 'Push image', 'Tag release', 'Health check']);
		expect(flattenProgress(null)).toEqual([]);
	});

	test('the active step is the deepest one still in flight', () => {
		const { root, build, push } = deploy();

		build.complete();
		push.info(0.3, 'layer 2 of 5');
		expect(activeStep(root.snapshot())).toBe('Push image: layer 2 of 5');
	});

	test('once everything is done the last step stays', () => {
		const { root, build, ship, push, tag, check } = deploy();

		// a parent counts as done only once it reports its own share too
		for (const node of [build, push, tag, ship, check]) {
			node.complete();
		}

		check.complete('answers');
		expect(activeStep(root.snapshot())).toBe('Health check: answers');
		expect(activeStep(undefined)).toBe('');
	});

	test('segments are the root tasks, toned by how they stand', () => {
		const { root, build, push, check } = deploy();

		build.complete();
		push.info(0.5);
		check.error(0, 'no answer');

		expect(progressSegments(root.snapshot()).map((segment) => `${segment.label}:${segment.tone}`)).toEqual(['Build:done', 'Ship:running', 'Health check:error']);

		const lone = new ProgressReporter('Single');
		expect(progressSegments(lone.snapshot()).map((segment) => segment.tone)).toEqual(['idle']);
	});

	test('applyProgress mirrors a snapshot into a card', () => {
		const { root, build } = deploy();
		const note = Notifications.push('loading', 'Deploying');

		build.complete();
		applyProgress(note, root.snapshot());

		const card = Notifications.items[0]!;
		expect(card.progress).toBe(Math.round(root.calculated * 100));
		expect(card.segments?.length).toBe(3);
		expect(card.detail).toBe('Push image');
	});
});

describe('progressFlash', () => {
	test('the card follows the reporter as it reports', () => {
		const { root, build, push } = deploy();
		const flash = progressFlash(root, 'Deploying web');

		expect(Notifications.items[0]!.level).toBe('loading');
		expect(Notifications.items[0]!.progress).toBe(0);

		build.complete();
		push.info(0.5, 'pushing');

		const card = Notifications.items[0]!;
		expect(card.progress).toBe(Math.round(root.calculated * 100));
		expect(card.detail).toBe('Push image: pushing');
		expect(card.segments?.[0]?.tone).toBe('done');
		expect(flash.note.closed).toBe(false);
	});

	test('succeed settles green and stops following', () => {
		const { root, build } = deploy();
		const flash = progressFlash(root, 'Deploying web');

		flash.succeed({ message: 'Deployed web' });
		build.complete();

		const card = Notifications.items[0]!;
		expect(card.level).toBe('success');
		expect(card.message).toBe('Deployed web');
		expect(card.progress).toBeNull();
		expect(card.segments).toBeNull();
		expect(card.closeable).toBe(true);
	});

	test('fail settles red with the error as detail', () => {
		const { root } = deploy();
		const flash = progressFlash(root, 'Deploying web');

		flash.fail(new Error('registry refused the push'));

		const card = Notifications.items[0]!;
		expect(card.level).toBe('error');
		expect(card.message).toBe('Deploying web');
		expect(card.detail).toBe('registry refused the push');
	});

	test('a settled card with an action stays open', () => {
		const { root } = deploy();
		const flash = progressFlash(root, 'Creating web');

		flash.succeed({ message: 'Created web', actions: [{ label: 'Start now', run: () => undefined }] });

		const card = Notifications.items[0]!;
		expect(card.actions.length).toBe(1);
		expect(card.expiresAt).toBeNull();
	});
});
