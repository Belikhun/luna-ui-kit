// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import ProgressTree from '../../src/lib/components/ProgressTree.svelte';
import { ProgressReporter } from '../../src/lib/progress';
import { render } from './helpers';

/** A tree mid-flight: Build done, Ship pushing, Health check not started. */
function midFlight(): ProgressReporter {
	const root = new ProgressReporter('Deploy');
	const build = root.child('Build');
	const ship = root.child('Ship');
	const push = ship.child('Push image');
	ship.child('Tag release');
	root.child('Health check');

	build.complete('built in 12 s');
	push.info(0.4, 'layer 2 of 5');

	return root;
}

function tones(target: HTMLElement): string[] {
	return [...target.querySelectorAll<HTMLElement>('.row')].map((row) => `${row.querySelector('.name')?.textContent}:${row.dataset.tone}`);
}

describe('ProgressTree', () => {
	test('one row per node, depth first, as a named list', () => {
		const { target } = render(ProgressTree, { root: midFlight().snapshot(), label: 'Deploy steps' });
		const list = target.querySelector('[role="list"]');

		expect(list?.getAttribute('aria-label')).toBe('Deploy steps');
		expect(target.querySelectorAll('[role="listitem"]').length).toBe(6);
		expect([...target.querySelectorAll('.name')].map((name) => name.textContent)).toEqual(['Deploy', 'Build', 'Ship', 'Push image', 'Tag release', 'Health check']);
	});

	test('deeper rows are indented', () => {
		const { target } = render(ProgressTree, { root: midFlight().snapshot() });
		const glyphs = [...target.querySelectorAll<HTMLElement>('.glyph')];

		expect(glyphs[0]!.style.marginLeft).toBe('0rem');
		expect(glyphs[2]!.style.marginLeft).toBe('1.25rem');
		expect(glyphs[3]!.style.marginLeft).toBe('2.5rem');
	});

	test('while running, finished steps tick and the rest spin', () => {
		const { target } = render(ProgressTree, { root: midFlight().snapshot(), state: 'running' });

		expect(tones(target)).toEqual(['Deploy:running', 'Build:okay', 'Ship:running', 'Push image:running', 'Tag release:running', 'Health check:running']);
		expect(target.querySelector('.row[data-node="0.0"] .msg')?.textContent).toBe('built in 12 s');
	});

	test('after a failure, steps that never started read as idle', () => {
		const root = midFlight();
		root.children[1]!.children[0]!.error(0.4, 'registry refused the push');

		const { target } = render(ProgressTree, { root: root.snapshot(), state: 'failed' });

		expect(tones(target)).toEqual(['Deploy:idle', 'Build:okay', 'Ship:idle', 'Push image:error', 'Tag release:idle', 'Health check:idle']);
	});

	test('a warning outranks being finished', () => {
		const root = new ProgressReporter('Backup');
		root.child('Copy').warn(1, 'two files skipped');

		const { target } = render(ProgressTree, { root: root.snapshot(), state: 'done' });

		expect(target.querySelector('.row[data-node="0.0"]')?.getAttribute('data-tone')).toBe('warn');
	});

	test('no snapshot renders an empty list', () => {
		const { target } = render(ProgressTree, { root: null });

		expect(target.querySelectorAll('.row').length).toBe(0);
	});
});
