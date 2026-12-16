// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import ChartPanelHarness from './fixtures/ChartPanelHarness.svelte';
import RefreshHarness from './fixtures/RefreshHarness.svelte';
import RefreshControl from '../../src/lib/components/RefreshControl.svelte';
import { click, render, settle } from './helpers';
import { formatAbsolute, formatLastUpdated, type RefreshReason } from '../../src/lib/components/refresh';

// GUIDELINES R5: a timed refresh is passive; these pin the kit's half of it

describe('ChartPanel through a reload', () => {
	test('a first load shows the placeholder', async () => {
		render(ChartPanelHarness, { expose: () => {} });
		await settle();
		expect(document.querySelector('.placeholder')).not.toBeNull();
		expect(document.querySelector('.plot')).toBeNull();
	});

	test('a reload keeps the drawn chart, dimmed, and its headline', async () => {
		let set: (status: 'ready' | 'loading' | 'empty' | 'error' | 'denied', headline?: string) => void = () => {};
		render(ChartPanelHarness, { expose: (fn: typeof set) => (set = fn) });
		set('ready', '1,204');
		await settle();
		const plot = document.querySelector('.plot');
		expect(plot).not.toBeNull();

		// screens usually drop the headline while loading
		set('loading', undefined);
		await settle();
		expect(document.querySelector('.placeholder')).toBeNull();
		expect(document.querySelector('.plot')).toBe(plot);
		expect(document.querySelector('.body')?.classList.contains('stale')).toBe(true);
		expect(document.querySelector('.headline')?.textContent).toBe('1,204');

		set('ready', '1,210');
		await settle();
		expect(document.querySelector('.plot')).toBe(plot);
		expect(document.querySelector('.body')?.classList.contains('stale')).toBe(false);
	});

	test('a reload of an empty chart keeps the empty state', async () => {
		let set: (status: 'ready' | 'loading' | 'empty' | 'error' | 'denied') => void = () => {};
		render(ChartPanelHarness, { expose: (fn: typeof set) => (set = fn) });
		set('empty');
		await settle();
		const empty = document.querySelector('.placeholder');
		set('loading');
		await settle();
		expect(document.querySelector('.placeholder')).toBe(empty);
	});

	test('an error clears it, so the next load shows the placeholder again', async () => {
		let set: (status: 'ready' | 'loading' | 'empty' | 'error' | 'denied') => void = () => {};
		render(ChartPanelHarness, { expose: (fn: typeof set) => (set = fn) });
		set('ready');
		await settle();
		set('error');
		await settle();
		set('loading');
		await settle();
		expect(document.querySelector('.plot')).toBeNull();
		expect(document.querySelector('.placeholder')).not.toBeNull();
	});
});

describe('RefreshControl', () => {
	test('the button asks for an active refresh', async () => {
		const calls: RefreshReason[] = [];
		const { target } = render(RefreshHarness, { calls, hold: async () => {} });
		await click(target.querySelector('button.now'));
		expect(calls).toEqual([{ passive: false }]);
	});

	test('an interval tick is passive and leaves the button still', async () => {
		localStorage.setItem('kit.refresh.passive-test', '5000');
		const calls: RefreshReason[] = [];
		let release: () => void = () => {};
		const { target } = render(RefreshHarness, { calls, hold: () => new Promise<void>((done) => (release = done)) });
		const button = target.querySelector<HTMLButtonElement>('button.now')!;

		await new Promise((done) => setTimeout(done, 5100));
		await settle();
		expect(calls).toEqual([{ passive: true }]);
		// the screen set its loading flag, yet nothing on the button moved
		expect(button.disabled).toBe(false);
		expect(button.querySelector('[data-spin], .spin, [spin]')).toBeNull();

		// a tick never stacks on a refresh still running
		await new Promise((done) => setTimeout(done, 5100));
		expect(calls.length).toBe(1);
		release();
		await settle();
	}, 15000);
});

describe('the Last updated stamp', () => {
	test('is relative and moves on by itself', async () => {
		const { target } = render(RefreshControl, { onrefresh: () => {}, lastUpdated: Date.now() - 4_000 });
		await settle();
		const when = (): string => target.querySelector('.when')?.textContent?.trim() ?? '';
		expect(when()).toBe('just now');

		await new Promise((done) => setTimeout(done, 1_800));
		await settle();
		expect(when()).toBe('5 sec ago');
	});

	test('reads in whole minutes and hours, then as a date', () => {
		const now = Date.parse('2026-12-16T12:00:00Z');
		expect(formatLastUpdated(now - 90_000, now)).toBe('1 min ago');
		expect(formatLastUpdated(now - 3 * 3_600_000, now)).toBe('3 h ago');
		expect(formatLastUpdated(now + 30_000, now)).toBe('just now');
		expect(formatLastUpdated(now - 2 * 86_400_000, now)).toBe(formatAbsolute(now - 2 * 86_400_000));
		expect(formatLastUpdated(null)).toBe('never');
	});
});
