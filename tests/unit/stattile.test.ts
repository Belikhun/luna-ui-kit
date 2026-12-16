// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import StatTile from '../../src/lib/components/StatTile.svelte';
import { deltaBetween, statDelta } from '../../src/lib/components/stattile';
import { render } from './helpers';

describe('stat deltas', () => {
	test('a rate changes in points, everything else in percent', () => {
		expect(deltaBetween(2.5, 2, 'percent', 'down')).toEqual({ value: 0.5, unit: 'points', good: 'down' });
		expect(deltaBetween(150, 100, 'count', 'up')).toEqual({ value: 50, unit: 'percent', good: 'up' });
	});

	test('nothing to compare gives null', () => {
		expect(deltaBetween(null, 1, 'count', 'up')).toBeNull();
		expect(deltaBetween(1, undefined, 'count', 'up')).toBeNull();
		expect(deltaBetween(5, 0, 'count', 'up')).toBeNull();
	});

	test('the colour comes from whether the direction is good', () => {
		expect(statDelta({ value: 12, unit: 'percent', good: 'up' })).toEqual({ direction: 'up', text: '+12%', points: false, tone: 'good' });
		expect(statDelta({ value: 0.44, unit: 'points', good: 'up' })).toEqual({ direction: 'up', text: '+0.4', points: true, tone: 'good' });
		expect(statDelta({ value: 3, unit: 'percent', good: 'down' }).tone).toBe('bad');
		expect(statDelta({ value: -3, unit: 'percent', good: 'neutral' })).toEqual({ direction: 'down', text: '−3%', points: false, tone: 'neutral' });
		expect(statDelta({ value: 0.01, unit: 'percent', good: 'up' }).direction).toBe('flat');
	});
});

describe('StatTile', () => {
	test('shows its label and value, and a busy placeholder while loading', () => {
		const { target } = render(StatTile, { label: 'Requests', value: 1820, unit: 'count' });
		expect(target.querySelector('.label')?.textContent).toContain('Requests');
		expect(target.querySelector('.value')?.textContent).toContain('1,820');

		const loading = render(StatTile, { label: 'Latency', value: null, loading: true });
		expect(loading.target.querySelector('[aria-busy="true"]')).not.toBeNull();
	});
});
