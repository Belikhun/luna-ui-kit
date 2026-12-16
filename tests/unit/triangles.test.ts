// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import TriangleBackground from '../../src/lib/components/TriangleBackground.svelte';
import { render, settle } from './helpers';

describe('TriangleBackground', () => {
	test('draws as many triangles as asked once mounted', async () => {
		const { target } = render(TriangleBackground, { count: 5 });
		await settle();
		expect(target.querySelectorAll('polygon').length).toBe(5);
	});

	test('the border style and hover are attributes, so motion stays a CSS concern', async () => {
		const { target } = render(TriangleBackground, { count: 2, style: 'border', hoverable: true });
		await settle();
		const svg = target.querySelector('svg')!;
		expect(svg.getAttribute('data-style')).toBe('border');
		expect(svg.classList.contains('hoverable')).toBe(true);
		expect(target.querySelectorAll('rect').length).toBe(2);
	});

	test('the field is hidden from assistive technology', () => {
		const { target } = render(TriangleBackground, { count: 1 });
		expect(target.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
	});
});
