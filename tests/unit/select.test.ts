// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import Select from '../../src/lib/components/Select.svelte';
import { click, render, settle } from './helpers';

const OPTIONS = [
	{ value: 'alpha', label: 'Alpha' },
	{ value: 'beta', label: 'Beta two' },
	{ value: 'gamma', label: 'Gamma', disabled: true }
];

describe('Select', () => {
	test('shows the chosen label and opens a listbox', async () => {
		const { target } = render(Select, { options: OPTIONS, value: 'beta', ariaLabel: 'Pick' });
		const box = target.querySelector<HTMLButtonElement>('button.box')!;
		expect(box.textContent).toContain('Beta two');
		expect(box.getAttribute('aria-haspopup')).toBe('listbox');
		await click(box);
		expect(box.getAttribute('aria-expanded')).toBe('true');
		expect(document.querySelectorAll('[role="option"]').length).toBe(3);
		expect(document.querySelector('[role="option"][aria-selected="true"]')?.textContent).toContain('Beta two');
	});

	test('picking calls onchange; a disabled entry cannot be picked', async () => {
		const picked: string[] = [];
		const { target } = render(Select, { options: OPTIONS, value: 'alpha', ariaLabel: 'Pick', onchange: (value: string) => picked.push(value) });
		await click(target.querySelector('button.box'));
		const options = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')];
		expect(options[2]!.disabled).toBe(true);
		await click(options[1]);
		expect(picked).toEqual(['beta']);
	});

	test('the filter narrows through the shared matcher and says when nothing matches', async () => {
		const { target } = render(Select, { options: OPTIONS, ariaLabel: 'Pick', searchable: true });
		await click(target.querySelector('button.box'));
		const input = document.querySelector<HTMLInputElement>('.find input')!;
		input.value = 'two bet';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		await settle();
		expect([...document.querySelectorAll('[role="option"]')].map((option) => option.textContent?.trim())).toEqual(['Beta two']);

		input.value = 'zzz';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		await settle();
		expect(document.querySelector('p.none')?.textContent).toContain('zzz');
	});
});
