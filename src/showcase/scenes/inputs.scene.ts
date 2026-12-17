// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { defineGroup, defineScene } from '../framework/types';
import InputsStage from './InputsStage.svelte';

/** What the inputs stage renders from. */
export interface InputsState {
	checked: boolean;
	toggled: boolean;
	level: number;
	distance: number;
	query: string;
	entered: number;
	view: string;
	region: string;
	regions: string[];
	order: string[];
}

const state = (): InputsState => ({
	checked: false,
	toggled: false,
	level: 500,
	distance: 12,
	query: '',
	entered: 0,
	view: 'list',
	region: 'hn',
	regions: [],
	order: ['First', 'Second', 'Third']
});

export default defineScene({
	id: 'inputs',
	name: 'showcase.scene.inputs',
	icon: 'inputText',
	covers: ['Checkbox', 'Toggle', 'SearchInput', 'SegmentedControl', 'Select', 'MultiSelect', 'OrderableList', 'LanguagePicker', 'Slider'],
	groups: [
		defineGroup({
			id: 'checks',
			name: 'Checkboxes and toggles',
			stage: InputsStage,
			state,
			steps: [
				{
					name: 'tick the checkbox',
					async run(ctx) {
						await ctx.click('[data-part="checks"] input[aria-label="Accept"]');
						ctx.assertIs('checked', ctx.state.checked);
					}
				},
				{
					name: 'turn the toggle on',
					async run(ctx) {
						await ctx.click('[data-part="checks"] input[aria-label="Auto restart"]');
						ctx.assertIs('toggled', ctx.state.toggled);
					}
				},
				{
					name: 'a disabled toggle stays off',
					run(ctx) {
						ctx.assertIs('disabled', (ctx.find('[data-part="checks"] input[aria-label="Locked"]') as HTMLInputElement).disabled);
					}
				},
				{
					name: 'the slider steps with the arrow keys and shows its value',
					trusted: true,
					async run(ctx) {
						const slider = ctx.find('[data-part="slider"] input[type="range"]') as HTMLInputElement;
						slider.focus();
						await ctx.press('ArrowRight');
						ctx.assertEqual('stepped', ctx.state.level, 600);
						ctx.assertEqual('shown', ctx.find('[data-part="slider"] .val span:not(.sizer)').textContent, '600 ms');
						ctx.assertEqual('read out', slider.getAttribute('aria-valuetext'), '600 ms');
					}
				},
				{
					name: 'a scaled slider draws its ticks and labels its ends',
					async run(ctx) {
						const scaled = ctx.find('[data-part="slider-scale"] .slider');

						ctx.assertIs('ticks drawn', scaled.querySelector('.ticks') !== null);
						ctx.assertEqual('ends', [...scaled.querySelectorAll('.ends span')].map((end) => end.textContent).join(' to '), '3 chunks to 32 chunks');
						ctx.assertIs('label hidden', scaled.querySelector('.lbl') === null);
						ctx.assertEqual('still named', scaled.querySelector('input')?.getAttribute('aria-label'), 'View distance');
					}
				}
			]
		}),
		defineGroup({
			id: 'search',
			name: 'Search and segments',
			stage: InputsStage,
			state,
			steps: [
				{
					name: 'type into the search box',
					async run(ctx) {
						await ctx.type('[data-part="search"] input', 'web');
						ctx.assertEqual('query', ctx.state.query, 'web');
					}
				},
				{
					name: 'clear the search box',
					async run(ctx) {
						await ctx.click('[data-part="search"] .clear');
						ctx.assertEqual('query', ctx.state.query, '');
					}
				},
				{
					name: 'pick a segment',
					async run(ctx) {
						await ctx.click('[data-part="search"] .seg [aria-checked="false"]');
						ctx.assertIs('changed', ctx.state.view !== 'list');
					}
				},
				{
					name: 'arrow keys move the segment',
					trusted: true,
					async run(ctx) {
						ctx.find('[data-part="search"] .seg [aria-checked="true"]').focus();
						await ctx.press('ArrowRight');
						ctx.assertIs('moved', ctx.state.view !== 'grid');
					}
				}
			]
		}),
		defineGroup({
			id: 'selects',
			name: 'Selects',
			stage: InputsStage,
			state,
			steps: [
				{
					name: 'open the select and pick an option',
					async run(ctx) {
						await ctx.click('[data-part="selects"] .sel .box');
						await ctx.click(ctx.findAll('[role="option"]').find((option) => option.textContent?.includes('Đà Nẵng'))!);
						ctx.assertEqual('region', ctx.state.region, 'dn');
					}
				},
				{
					name: 'a disabled option cannot be picked',
					async run(ctx) {
						await ctx.click('[data-part="selects"] .sel .box');

						const option = ctx.findAll('[role="option"]').find((entry) => entry.textContent?.includes('Singapore'));

						ctx.assertIs('disabled', (option as HTMLButtonElement | undefined)?.disabled);
						await ctx.press('Escape');
					}
				},
				{
					name: 'pick two regions',
					async run(ctx) {
						await ctx.click(ctx.findAll('[data-part="selects"] .sel .box')[2]!);

						for (const name of ['Hà Nội', 'Hồ Chí Minh']) {
							await ctx.click(ctx.findAll('[role="option"]').find((option) => option.textContent?.includes(name))!);
						}

						ctx.assertEqual('regions', [...ctx.state.regions].sort(), ['hcm', 'hn']);
						await ctx.press('Escape');
					}
				}
			]
		}),
		defineGroup({
			id: 'orderable',
			name: 'Orderable list',
			stage: InputsStage,
			state,
			steps: [
				{
					name: 'every row has a move handle with a name',
					run(ctx) {
						const handles = ctx.findAll('[data-part="orderable"] .handle');

						ctx.assertEqual('handles', handles.length, 3);
						ctx.assertIs('named', handles[0]!.getAttribute('aria-label'));
					}
				},
				{
					name: 'move a row down with the keyboard',
					trusted: true,
					async run(ctx) {
						ctx.find('[data-part="orderable"] .handle').focus();
						await ctx.press('ArrowDown');
						ctx.assertEqual('order', ctx.state.order, ['Second', 'First', 'Third']);
					}
				}
			]
		})
	]
});
