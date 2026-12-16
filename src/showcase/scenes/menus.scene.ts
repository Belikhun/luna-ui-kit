// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { defineGroup, defineScene } from '../framework/types';
import MenusStage from './MenusStage.svelte';

/** What the menus stage renders from. */
export interface MenusState {
	ran: string;
}

const state = (): MenusState => ({ ran: '' });

function menuItem(ctx: { findAll(selector: string): HTMLElement[] }, label: string): HTMLElement | undefined {
	return ctx.findAll('[role="menu"] [role="menuitem"]').find((item) => item.textContent?.includes(label));
}

export default defineScene({
	id: 'menus',
	name: 'showcase.scene.menus',
	icon: 'list',
	covers: ['Dropdown', 'ContextMenu'],
	groups: [
		defineGroup({
			id: 'dropdown',
			name: 'Dropdown',
			stage: MenusStage,
			state,
			steps: [
				{
					name: 'open the dropdown',
					async run(ctx) {
						await ctx.click('[data-part="dropdowns"] .trigger');
						await ctx.wait(50);
						ctx.assertNotNull('menu', menuItem(ctx, 'Start'));
					}
				},
				{
					name: 'focus lands on the first row',
					run(ctx) {
						ctx.assertEqual('focused', document.activeElement?.textContent?.trim(), 'Start');
					}
				},
				{
					name: 'arrow down and run the row',
					async run(ctx) {
						await ctx.press('ArrowDown');
						ctx.assertEqual('focused', document.activeElement?.textContent?.trim(), 'Stop');
						(document.activeElement as HTMLElement).click();
						await ctx.wait(200);
						ctx.assertEqual('ran', ctx.state.ran, 'stop');
					}
				},
				{
					name: 'a disabled row cannot run',
					async run(ctx) {
						await ctx.click('[data-part="dropdowns"] .trigger');
						await ctx.wait(50);
						ctx.assertIs('disabled', (menuItem(ctx, 'Archive') as HTMLButtonElement | undefined)?.disabled);
						await ctx.press('Escape');
						await ctx.wait(200);
					}
				}
			]
		}),
		defineGroup({
			id: 'context',
			name: 'Context menu',
			stage: MenusStage,
			state,
			steps: [
				{
					name: 'open at the pointer',
					async run(ctx) {
						await ctx.click('[data-part="context"]');
						await ctx.wait(50);
						ctx.assertNotNull('menu', menuItem(ctx, 'Open'));
					}
				},
				{
					name: 'shortcuts are labelled',
					run(ctx) {
						ctx.assertIs('shortcut', ctx.findAll('[role="menu"] .shortcut').length >= 2);
					}
				},
				{
					name: 'End jumps to the last row, Home back to the first',
					async run(ctx) {
						await ctx.press('End');
						ctx.assertEqual('last', document.activeElement?.textContent?.trim(), 'Remove');
						await ctx.press('Home');
						ctx.assertEqual('first', document.activeElement?.textContent?.trim().startsWith('Open'), true);
					}
				},
				{
					name: 'a letter jumps to its row',
					async run(ctx) {
						await ctx.press('m');
						ctx.assertEqual('typeahead', document.activeElement?.textContent?.trim().startsWith('Move to'), true);
					}
				},
				{
					name: 'right opens the submenu, a row there runs',
					async run(ctx) {
						await ctx.press('ArrowRight');
						await ctx.wait(100);

						const trash = menuItem(ctx, 'Trash');

						ctx.assertNotNull('submenu', trash);
						await ctx.click(trash!);
						await ctx.wait(200);
						ctx.assertEqual('ran', ctx.state.ran, 'trash');
					}
				},
				{
					name: 'escape closes and gives focus back',
					async run(ctx) {
						const area = ctx.find('[data-part="context"]');

						area.focus();
						await ctx.click(area);
						await ctx.wait(50);
						await ctx.press('Escape');
						await ctx.wait(200);
						ctx.assertIs('closed', !menuItem(ctx, 'Open'));
						ctx.assertEqual('focus back', document.activeElement, area);
					}
				}
			]
		})
	]
});
