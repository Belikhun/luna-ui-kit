// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { t } from '$lib';
import { defineGroup, defineScene } from '../framework/types';
import ChartsStage from './ChartsStage.svelte';

/** What the charts stage renders from. */
export interface ChartsState {
	status: 'ready' | 'loading' | 'empty' | 'error' | 'denied';
	selected: string | null;
}

const state = (): ChartsState => ({ status: 'ready', selected: null });

export default defineScene({
	id: 'charts',
	name: 'showcase.scene.charts',
	icon: 'chartLine',
	covers: ['TimeSeriesChart', 'ChartPanel', 'StackedBars', 'MiniBars', 'MiniSpark', 'StatGrid', 'StatTile', 'SeriesTable', 'RankedList', 'DistributionBar', 'CalendarGraph'],
	groups: [
		defineGroup({
			id: 'figures',
			name: 'Figures',
			stage: ChartsStage,
			state,
			steps: [
				{
					name: 'four tiles show their figures',
					run(ctx) {
						ctx.assertEqual('tiles', ctx.findAll('.stat-tile').length, 4);
						ctx.assertNotNull('loading', ctx.find('.stat-tile .value.none[aria-busy="true"]'));
					}
				},
				{
					name: 'the sparklines and bars draw',
					run(ctx) {
						ctx.assertIs('svg', ctx.findAll('[data-part="mini"] svg').length >= 3);
					}
				}
			]
		}),
		defineGroup({
			id: 'panels',
			name: 'Chart panels',
			stage: ChartsStage,
			state,
			steps: [
				{
					name: 'the chart draws a plot',
					run(ctx) {
						ctx.assertNotNull('svg', ctx.find('[data-part="panel"] svg'));
					}
				},
				{
					name: 'hide a series from the legend',
					async run(ctx) {
						const entry = ctx.find('[data-part="panel"] .legend .entry');
						await ctx.click(entry);
						ctx.assertEqual('pressed', entry.getAttribute('aria-pressed'), 'false');
					}
				},
				{
					name: 'switch to the table view',
					async run(ctx) {
						await ctx.click(`[data-part="panel"] .btn[aria-label="${t('kit.chart.showTable')}"]`);
						ctx.assertNotNull('table', ctx.find('[data-part="panel"] .table-view table'));
					}
				},
				{
					name: 'an error offers a retry',
					async run(ctx) {
						ctx.state.status = 'error';
						await ctx.tick();
						ctx.assertNotNull('placeholder', ctx.find('[data-part="panel"] .placeholder.error'));
						await ctx.click('[data-part="panel"] .placeholder.error button');
						ctx.assertEqual('status', ctx.state.status, 'ready');
					}
				}
			]
		}),
		defineGroup({
			id: 'lists',
			name: 'Lists and shares',
			stage: ChartsStage,
			state,
			steps: [
				{
					name: 'the distribution has three slices',
					run(ctx) {
						ctx.assertIs('slices', ctx.find('[data-part="distribution"]').textContent?.includes('Running'));
					}
				},
				{
					name: 'the ranked list shows four and expands',
					async run(ctx) {
						ctx.assertEqual('rows', ctx.findAll('[data-part="ranked"] li').length, 4);
						await ctx.click('[data-part="ranked"] .more');
						ctx.assertEqual('rows', ctx.findAll('[data-part="ranked"] li').length, 6);
					}
				},
				{
					name: 'pick a row',
					async run(ctx) {
						await ctx.click('[data-part="ranked"] button.row');
						ctx.assertEqual('selected', ctx.state.selected, '/api/items');
					}
				},
				{
					name: 'the calendar fills its days',
					run(ctx) {
						ctx.assertIs('cells', ctx.findAll('[data-part="calendar"] .cell').length > 300);
					}
				}
			]
		})
	]
});
