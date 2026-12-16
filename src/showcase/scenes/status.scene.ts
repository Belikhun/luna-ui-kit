// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { defineGroup, defineScene } from '../framework/types';
import StatusStage from './StatusStage.svelte';

/** What the status stage renders from. */
export interface StatusState {
	progress: number;
	at: number;
	updated: number | null;
	refreshed: number;
}

const state = (): StatusState => ({
	progress: 30,
	at: Date.UTC(2026, 10, 14, 7, 2, 11),
	updated: null,
	refreshed: 0
});

export default defineScene({
	id: 'status',
	name: 'showcase.scene.status',
	icon: 'circleCheck',
	covers: ['StatusBadge', 'ProgressBar', 'Spinner', 'DateTime', 'RefreshControl', 'Icon', 'ShellGlyph'],
	groups: [
		defineGroup({
			id: 'badges',
			name: 'Badges',
			stage: StatusStage,
			state,
			steps: [
				{
					name: 'every tone has a word',
					run(ctx) {
						for (const badge of ctx.findAll('[data-part="badges"] .badge')) {
							ctx.assertIs('label', badge.textContent?.trim());
						}
					}
				},
				{
					name: 'a registered tone reads its own word',
					run(ctx) {
						ctx.assertIs('sleeping', ctx.find('[data-part="badges"]').textContent?.includes('Sleeping'));
					}
				},
				{
					name: 'a badge with detail opens its popover',
					async run(ctx) {
						await ctx.click('[data-part="badges"] .info-trigger');
						ctx.assertIs('rows', document.body.textContent?.includes('82% used'));
					}
				}
			]
		}),
		defineGroup({
			id: 'progress',
			name: 'Progress and time',
			stage: StatusStage,
			state,
			steps: [
				{
					name: 'progress follows its value',
					async run(ctx) {
						ctx.state.progress = 75;
						await ctx.tick();
						ctx.assertIs('label', ctx.find('[data-part="bars"]').textContent?.includes('75%'));
					}
				},
				{
					name: 'refresh runs and stamps the time',
					async run(ctx) {
						await ctx.click('[data-part="misc"] .seg.now');
						await ctx.wait(200);
						ctx.assertEqual('refreshed', ctx.state.refreshed, 1);
						ctx.assertNotNull('stamp', ctx.state.updated);
					}
				},
				{
					name: 'a date opens its card',
					async run(ctx) {
						await ctx.click('[data-part="misc"] .info-trigger');
						ctx.assertIs('expanded', ctx.find('[data-part="misc"] .info-trigger').getAttribute('aria-expanded') === 'true');
					}
				}
			]
		})
	]
});
