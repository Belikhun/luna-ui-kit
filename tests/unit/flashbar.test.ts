// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { afterEach, describe, expect, test } from 'bun:test';
import Flash from '../../src/lib/components/Flash.svelte';
import Flashbar from '../../src/lib/components/Flashbar.svelte';
import { Notifications, Notify } from '../../src/lib/notifications.svelte';
import { progressFlash, ProgressReporter } from '../../src/lib/progress';
import { click, render, settle, text } from './helpers';

afterEach(() => {
	Notifications.clear();
	Notifications.collapsed = true;
});

describe('Flashbar', () => {
	test('renders nothing without cards', () => {
		const { target } = render(Flashbar, {});
		expect(target.querySelector('.flashbar')).toBeNull();
	});

	test('a card renders and dismisses', async () => {
		const { target } = render(Flashbar, {});
		Notify.info('Hello');
		await settle();
		expect(target.querySelector('.flash')?.textContent).toContain('Hello');
		await click(target.querySelector('.flash .x'));
		expect(Notifications.items.length).toBe(0);
	});

	test('several cards stack behind a bar that expands them', async () => {
		const { target } = render(Flashbar, {});
		Notify.error('one');
		Notify.error('two');
		Notify.error('three');
		await settle();
		expect(target.querySelectorAll('.flash').length).toBe(1);
		await click(target.querySelector('.bar'));
		expect(target.querySelectorAll('.flash').length).toBe(3);
	});

	test('an action runs and closes its card', async () => {
		let ran = 0;
		const { target } = render(Flashbar, {});
		Notify.error('broken', { actions: [{ label: 'Retry', run: () => (ran += 1) }] });
		await settle();
		await click(target.querySelector('.act'));
		expect(ran).toBe(1);
		expect(Notifications.items.length).toBe(0);
	});
});

describe('Flashbar progress cards', () => {
	test('a loading card with a percent draws one bar', async () => {
		const { target } = render(Flashbar, {});
		Notify.loading('Uploading', { progress: 40 });
		await settle();

		expect(target.querySelector('.flash[data-level="loading"] .pct')?.textContent).toBe('40%');
		expect(target.querySelectorAll('.segbar .seg').length).toBe(1);
		expect(target.querySelector<HTMLElement>('.segbar .fill')?.style.width).toBe('40%');
	});

	test('a reporter card draws one segment per task, with the step in flight', async () => {
		const { target } = render(Flashbar, {});
		const root = new ProgressReporter('Deploy');
		const build = root.child('Build');
		const ship = root.child('Ship');
		root.child('Health check');

		progressFlash(root, 'Deploying web');
		build.complete();
		ship.info(0.5, 'pushing');
		await settle();

		const segments = [...target.querySelectorAll<HTMLElement>('.segbar .seg')];
		expect(segments.map((segment) => segment.dataset.tone)).toEqual(['done', 'running', 'idle']);
		expect(segments.map((segment) => segment.getAttribute('aria-label'))).toEqual(['Build', 'Ship', 'Health check']);
		expect(target.querySelector('.taskline .task')?.textContent?.trim()).toBe('Ship: pushing');
		expect(target.querySelector('.taskline .count')?.textContent).toBe('(2/3)');
		expect(target.querySelector('.taskline .pct')?.textContent).toBe(`${Math.round(root.calculated * 100)}%`);
	});

	test('a settled reporter card loses its bar and can be closed', async () => {
		const { target } = render(Flashbar, {});
		const root = new ProgressReporter('Deploy');
		const flash = progressFlash(root, 'Deploying web');

		flash.fail(new Error('registry refused the push'));
		await settle();

		const card = target.querySelector('.flash');
		expect(card?.getAttribute('data-level')).toBe('error');
		expect(card?.querySelector('.segbar')).toBeNull();
		expect(card?.querySelector('.detail')?.textContent).toBe('registry refused the push');
		expect(card?.querySelector('.x')).not.toBeNull();
	});
});

describe('Flash', () => {
	test('a dismissable message has a named close button', async () => {
		let closed = false;
		const { target } = render(Flash, { kind: 'warning', dismiss: () => (closed = true), children: text('Careful') });
		expect(target.querySelector('.flash.warning')?.textContent).toContain('Careful');
		const button = target.querySelector('button');
		expect(button?.getAttribute('aria-label')).toBeTruthy();
		await click(button);
		expect(closed).toBe(true);
	});
});
