// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import ConfirmModal from '../../src/lib/components/ConfirmModal.svelte';
import Modal from '../../src/lib/components/Modal.svelte';
import { click, press, render, settle, text } from './helpers';

describe('Modal', () => {
	test('renders a named modal dialog while open', () => {
		const { target } = render(Modal, { title: 'Rename', open: true, children: text('Body') });
		const dialog = document.querySelector('[role="dialog"]')!;
		expect(dialog.getAttribute('aria-modal')).toBe('true');
		expect(dialog.getAttribute('aria-label')).toBe('Rename');
		expect(target.textContent).toContain('Body');
	});

	test('nothing renders while closed', () => {
		render(Modal, { title: 'Rename', open: false, children: text('Body') });
		expect(document.querySelector('[role="dialog"]')).toBeNull();
	});

	test('Escape and the close button dismiss it', async () => {
		render(Modal, { title: 'One', open: true, children: text('Body') });
		await press('Escape', window as unknown as Element);
		expect(document.querySelector('[role="dialog"]')).toBeNull();

		render(Modal, { title: 'Two', open: true, children: text('Body') });
		await click(document.querySelector('[role="dialog"] .x'));
		expect(document.querySelector('[role="dialog"]')).toBeNull();
	});

	test('a dialog that is not dismissable ignores Escape and has no close button', async () => {
		render(Modal, { title: 'Busy', open: true, dismissable: false, children: text('Uploading') });
		expect(document.querySelector('[role="dialog"] .x')).toBeNull();
		await press('Escape', window as unknown as Element);
		expect(document.querySelector('[role="dialog"]')).not.toBeNull();
	});

	test('focus moves into the dialog on open', async () => {
		render(Modal, { title: 'Focus', open: true, children: text('<input>', 'label') });
		await settle();
		expect(document.querySelector('[role="dialog"]')!.contains(document.activeElement)).toBe(true);
	});
});

describe('ConfirmModal', () => {
	test('confirm runs the verb; cancel only closes', async () => {
		let confirmed = 0;
		render(ConfirmModal, { open: true, title: 'Delete item', lead: 'Delete it?', confirmLabel: 'Delete', onconfirm: () => (confirmed += 1) });
		const buttons = [...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] .ft button')];
		expect(buttons.map((button) => button.textContent?.trim())).toEqual(['Cancel', 'Delete']);
		await click(buttons[0]);
		expect(confirmed).toBe(0);
		expect(document.querySelector('[role="dialog"]')).toBeNull();

		render(ConfirmModal, { open: true, title: 'Delete item', lead: 'Delete it?', confirmLabel: 'Delete', onconfirm: () => (confirmed += 1) });
		await click(document.querySelectorAll('[role="dialog"] .ft button')[1]);
		expect(confirmed).toBe(1);
	});
});
