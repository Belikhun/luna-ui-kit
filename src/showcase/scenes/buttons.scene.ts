// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { defineGroup, defineScene } from '../framework/types';
import ButtonsStage from './ButtonsStage.svelte';

/** What the buttons stage renders from. */
export interface ButtonsState {
	disabled: boolean;
	loading: boolean;
	pressed: boolean;
	clicks: number;
	confirmed: number;
	picked: string;
	asyncMs: number;
	holdSeconds: number;
	triangles: number;
}

const state = (): ButtonsState => ({
	disabled: false,
	loading: false,
	pressed: false,
	clicks: 0,
	confirmed: 0,
	picked: '',
	asyncMs: 300,
	holdSeconds: 0.3,
	triangles: 12
});

export default defineScene({
	id: 'buttons',
	name: 'showcase.scene.buttons',
	icon: 'hand',
	covers: ['Btn', 'ButtonGroup', 'SplitBtn', 'TriangleBackground'],
	groups: [
		defineGroup({
			id: 'states',
			name: 'Btn states',
			stage: ButtonsStage,
			state,
			steps: [
				{
					name: 'every button has a type',
					run(ctx) {
						for (const button of ctx.findAll('button')) {
							ctx.assertIs(`type of "${button.textContent?.trim()}"`, button.getAttribute('type'));
						}
					}
				},
				{
					name: 'click a normal button',
					async run(ctx) {
						await ctx.click('[data-part="variants"] .btn.normal');
						ctx.assertEqual('clicks', ctx.state.clicks, 1);
					}
				},
				{
					name: 'icon-only buttons have a name',
					run(ctx) {
						ctx.assertEqual('icon label', ctx.find('[data-part="variants"] .btn.icon').getAttribute('aria-label'), 'Settings');
					}
				},
				{
					name: 'disable all buttons',
					async run(ctx) {
						ctx.state.disabled = true;
						await ctx.tick();

						for (const button of ctx.findAll('[data-part="variants"] button')) {
							ctx.assertIs('disabled', (button as HTMLButtonElement).disabled);
						}
					}
				},
				{
					name: 'enable all buttons',
					async run(ctx) {
						ctx.state.disabled = false;
						await ctx.tick();
						ctx.assertIs('enabled', !(ctx.find('[data-part="variants"] button') as HTMLButtonElement).disabled);
					}
				},
				{
					name: 'set loading on all buttons',
					async run(ctx) {
						ctx.state.loading = true;
						await ctx.tick();
						ctx.assertEqual('busy', ctx.find('[data-part="variants"] .btn.primary').getAttribute('aria-busy'), 'true');
						ctx.assertNotNull('spinner', ctx.find('[data-part="variants"] .btn.primary .spinner'));
					}
				},
				{
					name: 'clear loading',
					async run(ctx) {
						ctx.state.loading = false;
						await ctx.tick();
						ctx.assertEqual('busy', ctx.find('[data-part="variants"] .btn.primary').getAttribute('aria-busy'), null);
					}
				},
				{
					name: 'toggle a pressed button',
					async run(ctx) {
						await ctx.click('[data-part="states"] .btn[aria-pressed]');
						ctx.assertEqual('aria-pressed', ctx.find('[data-part="states"] .btn[aria-pressed]').getAttribute('aria-pressed'), 'true');
					}
				},
				{
					name: 'href renders a link, external opens a new tab',
					run(ctx) {
						const external = ctx.find('[data-part="states"] a[target="_blank"]');

						ctx.assertEqual('rel', external.getAttribute('rel'), 'noreferrer');
					}
				},
				{
					name: 'async click shows the spinner until it settles',
					async run(ctx) {
						const button = ctx.findAll('[data-part="states"] .btn.primary').find((item) => item.textContent?.includes('Async'));

						ctx.assertNotNull('async button', button);
						await ctx.click(button!);
						ctx.assertEqual('busy while running', button!.getAttribute('aria-busy'), 'true');
						await ctx.wait(ctx.state.asyncMs + 100);
						await ctx.tick();
						ctx.assertEqual('settled', button!.getAttribute('aria-busy'), null);
					}
				},
				{
					name: 'hold to confirm fires after the hold',
					async run(ctx) {
						const button = ctx.find('[data-part="states"] .btn.danger');

						button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
						await ctx.wait(100);
						ctx.assertEqual('not yet', ctx.state.confirmed, 0);
						await ctx.wait(ctx.state.holdSeconds * 1000 + 200);
						await ctx.tick();
						ctx.assertEqual('confirmed', ctx.state.confirmed, 1);
					}
				}
			]
		}),
		defineGroup({
			id: 'groups',
			name: 'Groups and split buttons',
			stage: ButtonsStage,
			state,
			steps: [
				{
					name: 'a group is a labelled group',
					run(ctx) {
						ctx.assertEqual('role', ctx.find('[data-part="groups"] .btn-group').getAttribute('role'), 'group');
					}
				},
				{
					name: 'the left half runs the usual action',
					async run(ctx) {
						await ctx.click('[data-part="groups"] .split .btn');
						ctx.assertEqual('picked', ctx.state.picked, 'create');
					}
				},
				{
					name: 'the caret opens the alternatives',
					async run(ctx) {
						const caret = ctx.findAll('[data-part="groups"] .split .btn')[1];

						ctx.assertNotNull('caret', caret);
						await ctx.click(caret!);
						await ctx.wait(50);

						const item = ctx.findAll('[role="menu"] button').find((entry) => entry.textContent?.includes('Import'));

						ctx.assertNotNull('menu item', item);
						await ctx.click(item!);
						await ctx.wait(50);
						ctx.assertEqual('picked', ctx.state.picked, 'import');
					}
				},
				{
					name: 'triangles draw their polygons',
					async run(ctx) {
						ctx.state.triangles = 5;
						await ctx.tick();
						ctx.assertEqual('polygons', ctx.find('[data-part="triangles"] .tile').querySelectorAll('polygon').length, 5);
					}
				}
			]
		})
	]
});
