// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { kitConfig } from '$lib';
import { defineGroup, defineScene } from '../framework/types';
import TablesStage from './TablesStage.svelte';

/** A row of the demo tables. */
export interface Row {
	id: string;
	name: string;
	state: string;
	size: number;
	region: string;
}

/** What the tables stage renders from. */
export interface TablesState {
	rows: Row[];
	selected: Set<string>;
	search: string;
	page: number;
	opened: string;
}

const STATES = ['running', 'stopped', 'failed', 'starting'];

const state = (): TablesState => ({
	rows: Array.from({ length: 12 }, (_, index) => ({
		id: `r${index}`,
		name: `item-${String(index + 1).padStart(2, '0')}`,
		state: STATES[index % STATES.length]!,
		size: (index * 37) % 100 + 5,
		region: index % 2 ? 'hn' : 'hcm'
	})),
	selected: new Set(),
	search: '',
	page: 1,
	opened: ''
});

export default defineScene({
	id: 'tables',
	name: 'showcase.scene.tables',
	icon: 'table',
	covers: ['DataTable', 'ResourceTable', 'PagingBar', 'ResourceIdValue', 'CopyValue'],
	groups: [
		defineGroup({
			id: 'data',
			name: 'Data table',
			stage: TablesStage,
			state,
			steps: [
				{
					name: 'the first page shows five rows',
					run(ctx) {
						ctx.assertEqual('rows', ctx.findAll('[data-part="data"] tbody tr').filter((row) => !row.classList.contains('expanded')).length >= 5, true);
					}
				},
				{
					name: 'sort by size',
					async run(ctx) {
						const header = ctx.findAll('[data-part="data"] th').find((th) => th.textContent?.includes('Size'))!;

						await ctx.click(header.querySelector('.hcell')!);
						ctx.assertIs('sorted', header.getAttribute('aria-sort'));
					}
				},
				{
					name: 'the sortable header answers the keyboard',
					async run(ctx) {
						const header = ctx.findAll('[data-part="data"] th').find((th) => th.textContent?.includes('Name'))!;
						const cell = header.querySelector<HTMLElement>('.hcell')!;

						ctx.assertEqual('tab stop', cell.getAttribute('tabindex'), '0');
						cell.focus();
						await ctx.press('Enter');
						ctx.assertIs('sorted', header.getAttribute('aria-sort'));
					}
				},
				{
					name: 'select every row on the page',
					async run(ctx) {
						await ctx.click('[data-part="data"] thead input[type="checkbox"]');
						ctx.assertIs('selected', ctx.state.selected.size >= 5);
					}
				},
				{
					name: 'the next page',
					async run(ctx) {
						const next = ctx.findAll('[data-part="data"] .paging .nav')[1];

						ctx.assertNotNull('next', next);
						await ctx.click(next!);
					}
				},
				{
					name: 'layout prefs are kept under the kit prefix',
					async run(ctx) {
						ctx.assertNotNull('gear', ctx.find('[data-part="data"] .gear'));

						// a sort is a preference, so the table has written one
						ctx.assertNotNull('saved', localStorage.getItem(`${kitConfig().storagePrefix}.table.demo-data`));
					}
				}
			]
		}),
		defineGroup({
			id: 'resource',
			name: 'Resource table',
			stage: TablesStage,
			state,
			steps: [
				{
					name: 'search narrows the rows',
					async run(ctx) {
						await ctx.type('[data-part="resource"] .search input', 'item-01');
						await ctx.wait(50);
						ctx.assertEqual('search', ctx.state.search, 'item-01');
						ctx.assertEqual('rows', ctx.findAll('[data-part="resource"] tbody tr').length, 1);
					}
				},
				{
					name: 'right-click a row for its verbs',
					async run(ctx) {
						const row = ctx.find('[data-part="resource"] tbody tr');

						row.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 200, clientY: 200 }));
						await ctx.wait(50);

						const open = ctx.findAll('[role="menuitem"]').find((item) => item.textContent?.includes('Open item-01'));

						ctx.assertNotNull('verb', open);
						await ctx.click(open!);
						await ctx.wait(100);
						ctx.assertEqual('opened', ctx.state.opened, 'item-01');
					}
				}
			]
		}),
		defineGroup({
			id: 'bits',
			name: 'Paging and ids',
			stage: TablesStage,
			state,
			steps: [
				{
					name: 'page forward',
					async run(ctx) {
						await ctx.click('[data-part="bits"] .paging .nav:last-child');
						ctx.assertEqual('page', ctx.state.page, 2);
					}
				},
				{
					name: 'resource ids stack one per line',
					run(ctx) {
						ctx.assertIs('both', ctx.find('[data-part="bits"]').textContent?.includes('kit:item/web-02'));
					}
				}
			]
		})
	]
});
