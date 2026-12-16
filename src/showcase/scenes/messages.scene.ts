// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { Notifications, TooltipState } from '$lib';
import { defineGroup, defineScene } from '../framework/types';
import MessagesStage from './MessagesStage.svelte';

/** What the messages stage renders from. */
export interface MessagesState {
	dismissable: string;
	dismissed: string | null;
	retried: number;
	built: boolean;
}

const state = (): MessagesState => ({ dismissable: 'warning', dismissed: null, retried: 0, built: false });

export default defineScene({
	id: 'messages',
	name: 'showcase.scene.messages',
	icon: 'bell',
	covers: ['Flash', 'Flashbar', 'TooltipHost'],
	groups: [
		defineGroup({
			id: 'inline',
			name: 'Inline messages',
			stage: MessagesStage,
			state,
			steps: [
				{
					name: 'every kind renders',
					run(ctx) {
						ctx.assertEqual('count', ctx.findAll('[data-part="inline"] > *').length, 4);
					}
				},
				{
					name: 'a dismissable message closes',
					async run(ctx) {
						await ctx.click('[data-part="inline"] button');
						ctx.assertEqual('dismissed', ctx.state.dismissed, 'warning');
					}
				}
			]
		}),
		defineGroup({
			id: 'flashbar',
			name: 'Flash cards',
			stage: MessagesStage,
			state,
			steps: [
				{
					name: 'raise three cards',
					async run(ctx) {
						await ctx.click('[data-kit-target="raise"] button');
						ctx.assertEqual('cards', Notifications.ordered.length, 3);
						ctx.assertIs('drawn', document.querySelectorAll('.flashbar .flash').length > 0);
					}
				},
				{
					name: 'a card action runs',
					async run(ctx) {
						const expand = document.querySelector<HTMLElement>('.flashbar .bar');

						if (expand && Notifications.collapsed) {
							await ctx.click(expand);
						}

						const act = document.querySelector<HTMLElement>('.flashbar .act');
						ctx.assertNotNull('action', act);
						await ctx.click(act!);
						ctx.assertEqual('retried', ctx.state.retried, 1);
					}
				},
				{
					name: 'a job settles to success',
					async run(ctx) {
						Notifications.clear();
						await ctx.click('[data-kit-target="job"] button');
						await ctx.wait(300);
						ctx.assertIs('built', ctx.state.built);
						ctx.assertEqual('level', Notifications.ordered[0]?.level, 'success');
					}
				}
			]
		}),
		defineGroup({
			id: 'tooltip',
			name: 'Tooltip',
			stage: MessagesStage,
			state,
			steps: [
				{
					name: 'hover shows the hint',
					async run(ctx) {
						await ctx.hover('[data-part="hint"]');
						await ctx.wait(50);
						ctx.assertEqual('content', TooltipState.content, 'A hint from the kit tooltip');
						ctx.assertNotNull('host', document.querySelector('[role="tooltip"]'));
					}
				}
			]
		})
	]
});
