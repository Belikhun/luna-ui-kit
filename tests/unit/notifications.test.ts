// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { afterEach, describe, expect, test } from 'bun:test';
import { AUTOCLOSE_MS, KEEP_LEVELS, Notifications, Notify, withNotification } from '../../src/lib/notifications.svelte';

afterEach(() => {
	Notifications.clear();
});

describe('notifications', () => {
	test('newest first, counted by level', () => {
		Notify.info('one');
		Notify.error('two');
		expect(Notifications.ordered.map((item) => item.message)).toEqual(['two', 'one']);
		expect(Notifications.counts.error).toBe(1);
		expect(Notifications.counts.info).toBe(1);
	});

	test('problems and work in flight stay; the rest fade', () => {
		expect(KEEP_LEVELS).toEqual(['warning', 'error', 'loading']);
		const info = Notify.info('fades');
		const error = Notify.error('stays');
		const items = Notifications.items;
		expect(items.find((item) => item.id === info.id)?.autocloseMs).toBe(AUTOCLOSE_MS);
		expect(items.find((item) => item.id === error.id)?.autocloseMs).toBeNull();
	});

	test('a handle changes its card and closes it', () => {
		const handle = Notify.loading('Working');
		expect(handle.level).toBe('loading');
		handle.set({ level: 'success', message: 'Done', closeable: true });
		expect(Notifications.items[0]?.message).toBe('Done');
		expect(handle.level).toBe('success');
		handle.close();
		expect(handle.closed).toBe(true);
		expect(handle.set({ message: 'late' })).toBe(handle);
	});

	test('autoclose closes after the given time', async () => {
		const handle = Notify.error('soon gone').autoclose(10);
		await new Promise((done) => setTimeout(done, 30));
		expect(handle.closed).toBe(true);
	});

	test('withNotification settles to success with the result', async () => {
		const result = await withNotification('Saving', async () => 42, (value) => `Saved ${value}`);
		expect(result).toBe(42);
		expect(Notifications.items[0]?.level).toBe('success');
		expect(Notifications.items[0]?.message).toBe('Saved 42');
	});

	test('withNotification turns a throw into an error card', async () => {
		const result = await withNotification('Saving', async () => {
			throw new Error('disk full');
		});
		expect(result).toBeUndefined();
		expect(Notifications.items[0]?.level).toBe('error');
		expect(Notifications.items[0]?.detail).toBe('disk full');
	});
});
