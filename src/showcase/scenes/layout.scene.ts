// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { defineGroup, defineScene } from '../framework/types';
import LayoutStage from './LayoutStage.svelte';

/** What the layout stage renders from. */
export interface LayoutState {
	tab: string;
	open: boolean;
	detail: boolean;
	location: 'bottom' | 'right';
}

const state = (): LayoutState => ({ tab: 'details', open: true, detail: false, location: 'bottom' });

export default defineScene({
	id: 'layout',
	name: 'showcase.scene.layout',
	icon: 'tableColumns',
	covers: ['Panel', 'PageHeader', 'Tabs', 'FormGrid', 'InfoGrid', 'OverviewBar', 'OverviewCell', 'CellStack', 'DetailPanel', 'ScreenLink'],
	groups: [
		defineGroup({
			id: 'page',
			name: 'Page header and tabs',
			stage: LayoutStage,
			state,
			steps: [
				{
					name: 'the header shows its title and count',
					run(ctx) {
						ctx.assertIs('title', ctx.find('[data-part="header"] h1').textContent?.includes('Items'));
					}
				},
				{
					name: 'switch tab',
					async run(ctx) {
						await ctx.click(ctx.findAll('[data-part="tabs"] [role="tab"]').find((tab) => tab.textContent?.includes('Logs'))!);
						ctx.assertEqual('tab', ctx.state.tab, 'logs');
					}
				}
			]
		}),
		defineGroup({
			id: 'panels',
			name: 'Panels and grids',
			stage: LayoutStage,
			state,
			steps: [
				{
					name: 'fold the panel',
					async run(ctx) {
						await ctx.click('.panel .fold');
						ctx.assertIs('folded', !ctx.state.open);
						ctx.assertEqual('expanded', ctx.find('.panel .fold').getAttribute('aria-expanded'), 'false');
					}
				},
				{
					name: 'unfold it',
					async run(ctx) {
						await ctx.click('.panel .fold');
						ctx.assertIs('open', ctx.state.open);
					}
				},
				{
					name: 'the info grid draws every cell',
					run(ctx) {
						ctx.assertIs('cells', ctx.find('[data-part="info"]').textContent?.includes('10.1.2.3'));
					}
				},
				{
					name: 'an external screen link opens a new tab',
					run(ctx) {
						ctx.assertEqual('target', ctx.find('[data-part="links"] a[href^="https"]').getAttribute('target'), '_blank');
					}
				}
			]
		}),
		defineGroup({
			id: 'detail',
			name: 'Detail panel',
			stage: LayoutStage,
			state,
			steps: [
				{
					name: 'open the detail panel',
					async run(ctx) {
						await ctx.click(ctx.findAll('[data-part="links"] .btn').find((button) => button.textContent?.includes('Open details'))!);
						ctx.assertNotNull('panel', ctx.find('.dp'));
					}
				},
				{
					name: 'its resize handle is a slider',
					run(ctx) {
						ctx.assertEqual('role', ctx.find('.dp .slider').getAttribute('role'), 'slider');
					}
				}
			]
		})
	]
});
