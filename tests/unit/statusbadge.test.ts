// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { afterEach, describe, expect, test } from 'bun:test';
import StatusBadge from '../../src/lib/components/StatusBadge.svelte';
import { FALLBACK_STYLE, registerStatusTones, STATE_STYLES, stateStyle } from '../../src/lib/components/statusbadge';
import { addStrings, setLanguage } from '../../src/lib/i18n.svelte';
import { render, settle } from './helpers';

afterEach(() => {
	setLanguage('en');
});

describe('status badges', () => {
	test('every known state has a word', () => {
		for (const state of Object.keys(STATE_STYLES)) {
			const { target } = render(StatusBadge, { state });
			expect(target.textContent?.trim().length, state).toBeGreaterThan(0);
		}
	});

	test('an unknown word reads as itself with the neutral look', () => {
		expect(stateStyle('mystery')).toBe(FALLBACK_STYLE);
		const { target } = render(StatusBadge, { state: 'mystery' });
		expect(target.textContent?.trim()).toBe('Mystery');
	});

	test('an app teaches the kit its own state', async () => {
		registerStatusTones({ hibernating: { color: 'var(--info)', icon: 'clock' } });
		addStrings('en', { kit: { status: { hibernating: 'Hibernating' } } });
		addStrings('vi', { kit: { status: { hibernating: 'Ngủ đông' } } });
		expect(stateStyle('hibernating').icon).toBe('clock');
		const { target } = render(StatusBadge, { state: 'hibernating' });
		expect(target.textContent?.trim()).toBe('Hibernating');
		setLanguage('vi');
		await settle();
		expect(target.textContent?.trim()).toBe('Ngủ đông');
	});

	test('detail turns the word into a popover trigger', () => {
		const { target } = render(StatusBadge, { state: 'warning', detail: 'Disk almost full' });
		expect(target.querySelector('button[aria-expanded]')).not.toBeNull();
	});
});
