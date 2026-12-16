// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { afterEach, describe, expect, test } from 'bun:test';
import Flash from '../../src/lib/components/Flash.svelte';
import Flashbar from '../../src/lib/components/Flashbar.svelte';
import { Notifications, Notify } from '../../src/lib/notifications.svelte';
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
