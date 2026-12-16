// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { kitConfig, TooltipState } from '$lib';
import { defineGroup, defineScene } from '../framework/types';
import FrameStage from './FrameStage.svelte';
import ShellStage from './ShellStage.svelte';

/** What the shell stage renders from. */
export interface ShellState {
	path: string;
	collapsed: boolean;
	toggles: number;
}

const state = (): ShellState => ({ path: '/apps/web/settings', collapsed: false, toggles: 0 });

/** Reads the frame's remembered menu state. */
function remembered(): string | null {
	try {
		return localStorage.getItem(`${kitConfig().storagePrefix}.nav.collapsed`);
	} catch {
		return null;
	}
}

export default defineScene({
	id: 'shell',
	name: 'showcase.scene.shell',
	icon: 'sidebarFlip',
	covers: ['ConsoleShell', 'SideNav', 'Crumbs'],
	groups: [
		defineGroup({
			id: 'sidenav',
			name: 'Side menu',
			stage: ShellStage,
			state,
			steps: [
				{
					name: 'the current page is marked',
					run(ctx) {
						const current = ctx.find('[data-part="nav"] [aria-current="page"]');
						ctx.assertIs('apps', current.textContent?.includes('Apps'));
					}
				},
				{
					name: 'a coming item carries its tag',
					run(ctx) {
						ctx.assertNotNull('soon', ctx.find('[data-part="nav"] .soon'));
					}
				},
				{
					name: 'collapse keeps every icon',
					async run(ctx) {
						await ctx.click('[data-part="nav"] .collapse');
						ctx.assertIs('collapsed', ctx.state.collapsed);
						ctx.assertEqual('toggle', ctx.find('[data-part="nav"] .collapse').getAttribute('aria-expanded'), 'false');

						const links = ctx.findAll('[data-part="nav"] a.nl');
						ctx.assertEqual('links', links.length, 6);

						for (const link of links) {
							ctx.assertNotNull('icon', link.querySelector('icon'));
							ctx.assertIs('label', link.getAttribute('aria-label'));
							ctx.assertIs('no title', !link.hasAttribute('title'));
						}

						ctx.assertEqual('text', ctx.findAll('[data-part="nav"] .label').length, 0);
					}
				},
				{
					name: 'a folded item names itself in the tooltip',
					async run(ctx) {
						await ctx.hover(ctx.findAll('[data-part="nav"] a.nl')[1]!);
						await ctx.wait(50);
						ctx.assertEqual('tooltip', TooltipState.content, 'Releases');
						ctx.assertEqual('side', TooltipState.position, 'right');
					}
				},
				{
					name: 'expand again',
					async run(ctx) {
						await ctx.click('[data-part="nav"] .collapse');
						ctx.assertIs('expanded', !ctx.state.collapsed);
						ctx.assertEqual('toggles', ctx.state.toggles, 2);
						ctx.assertEqual('labels', ctx.findAll('[data-part="nav"] .label').length, 6);
					}
				}
			]
		}),
		defineGroup({
			id: 'crumbs',
			name: 'Breadcrumbs',
			stage: ShellStage,
			state,
			steps: [
				{
					name: 'the trail ends at the current page',
					run(ctx) {
						const here = ctx.find('[data-part="crumbs"] [aria-current="page"]');
						ctx.assertEqual('last', here.textContent?.trim(), 'Settings');
						ctx.assertIs('links', ctx.findAll('[data-part="crumbs"] a').length >= 2);
					}
				},
				{
					name: 'the trail follows the path',
					async run(ctx) {
						ctx.state.path = '/apps/api/settings';
						await ctx.tick();
						ctx.assertIs('segment', ctx.find('[data-part="crumbs"]').textContent?.includes('api'));
					}
				}
			]
		}),
		defineGroup({
			id: 'frame',
			name: 'Page frame',
			stage: FrameStage,
			state,
			steps: [
				{
					name: 'the frame has its bars',
					run(ctx) {
						ctx.assertNotNull('top', document.querySelector('.app > .topnav'));
						ctx.assertNotNull('status', document.querySelector('.app .statusbar'));
						ctx.assertNotNull('main', document.querySelector('.app main.content'));
					}
				},
				{
					name: 'the page menu folds and is remembered',
					async run(ctx) {
						const toggle = document.querySelector<HTMLElement>('.app > .body > .column > .mid > .sidenav .collapse');
						ctx.assertNotNull('toggle', toggle);
						await ctx.click(toggle!);
						ctx.assertNotNull('folded', document.querySelector('.app.nav-collapsed'));
						ctx.assertEqual('saved', remembered(), '1');
						await ctx.click(toggle!);
						ctx.assertEqual('saved', remembered(), '0');
					}
				}
			]
		})
	]
});
