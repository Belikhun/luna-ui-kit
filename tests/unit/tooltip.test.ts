// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import { clampTooltip, hideTooltip, refreshTooltip, showTooltip, tooltip, TooltipState } from '../../src/lib/tooltip.svelte';
import { settle } from './helpers';

function anchor(): HTMLElement {
	const element = document.createElement('button');
	document.body.append(element);

	return element;
}

describe('tooltip', () => {
	test('show anchors the card and hide releases it', async () => {
		const element = anchor();
		showTooltip(element, { content: 'Copy', position: 'right' });
		expect(TooltipState.target).toBe(element);
		expect(TooltipState.content).toBe('Copy');
		expect(TooltipState.position).toBe('right');
		expect(TooltipState.mounted).toBe(true);

		hideTooltip(element);
		expect(TooltipState.target).toBeNull();
		expect(TooltipState.visible).toBe(false);
		await settle();
	});

	test('empty content shows nothing', () => {
		hideTooltip();
		const element = anchor();
		showTooltip(element, { content: '' });
		expect(TooltipState.target).not.toBe(element);
	});

	test('hiding another element leaves the card alone', () => {
		const one = anchor();
		const two = anchor();
		showTooltip(one, { content: 'One' });
		hideTooltip(two);
		expect(TooltipState.target).toBe(one);
		hideTooltip();
	});

	test('a content thunk is read again on refresh', () => {
		let word = 'Copy';
		const element = anchor();
		showTooltip(element, { content: () => word });
		word = 'Copied';
		refreshTooltip();
		expect(TooltipState.content).toBe('Copied');
		hideTooltip();
	});

	test('clamp keeps the card inside the viewport', () => {
		const element = anchor();
		showTooltip(element, { content: 'Edge', position: 'top' });
		TooltipState.x = window.innerWidth - 2;
		TooltipState.y = 2;
		clampTooltip(200, 40);
		expect(TooltipState.x + 100).toBeLessThanOrEqual(window.innerWidth - 16);
		expect(TooltipState.y - 40).toBeGreaterThanOrEqual(16);
		hideTooltip();
	});

	test('the action shows on enter, hides on leave, and quiets a menu trigger once pressed', () => {
		const element = anchor();
		const action = tooltip(element, { content: 'Hint' });
		element.dispatchEvent(new MouseEvent('mouseenter'));
		expect(TooltipState.content).toBe('Hint');
		element.dispatchEvent(new MouseEvent('mouseleave'));
		expect(TooltipState.target).toBeNull();

		element.setAttribute('aria-haspopup', 'menu');
		element.dispatchEvent(new PointerEvent('pointerdown'));
		element.dispatchEvent(new MouseEvent('mouseenter'));
		expect(TooltipState.target).toBeNull();
		action.destroy();
	});
});
