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
	covers: ['Panel', 'PageHeader', 'Tabs', 'FormGrid', 'InfoGrid', 'OverviewBar', 'OverviewCell', 'CellStack', 'DetailPanel', 'ScreenLink', 'ScrollableContainer'],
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
			id: 'scroll',
			name: 'Scrolling',
			stage: LayoutStage,
			state,
			steps: [
				{
					name: 'the list overflows its box and draws its own thumb',
					run(ctx) {
						const content = ctx.find('[data-part="scroll"] .scrollable > .content');
						ctx.assertIs('overflows', content.scrollHeight > content.clientHeight);
						ctx.assertIs('custom bar', ctx.find('[data-part="scroll"] .scrollable').classList.contains('custom'));
					}
				},
				{
					name: 'the controller eases to the bottom',
					async run(ctx) {
						await ctx.click(ctx.findAll('[data-part="scroll"] .btn').find((button) => button.textContent?.includes('To bottom'))!);
						await ctx.wait(1500);
						const content = ctx.find('[data-part="scroll"] .scrollable > .content');
						ctx.assertIs('at the end', content.scrollHeight - content.clientHeight - content.scrollTop < 2);
					}
				},
				{
					name: 'and back to the top',
					async run(ctx) {
						await ctx.click(ctx.findAll('[data-part="scroll"] .btn').find((button) => button.textContent?.includes('To top'))!);
						await ctx.wait(1500);
						ctx.assertEqual('top', ctx.find('[data-part="scroll"] .scrollable > .content').scrollTop, 0);
					}
				},
				{
					name: 'a vertical wheel moves a sideways strip sideways',
					trusted: true,
					async run(ctx) {
						const content = ctx.find('[data-part="strip"] .scrollable > .content');
						ctx.assertIs('overflows', content.scrollWidth > content.clientWidth);
						await ctx.wheel(content, 100);
						await ctx.wait(1000);
						ctx.assertIs('moved', content.scrollLeft > 0);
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
