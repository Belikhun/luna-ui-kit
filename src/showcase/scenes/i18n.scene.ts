// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { addStrings, language, setLanguage, t } from '$lib';
import { defineGroup, defineScene } from '../framework/types';
import I18nStage from './I18nStage.svelte';

/** What the language stage renders from. */
export interface I18nState {
	name: string;
}

const state = (): I18nState => ({ name: 'Mai' });

/** The English greeting before the override step, put back after it. */
let original = '';

export default defineScene({
	id: 'i18n',
	name: 'showcase.scene.i18n',
	icon: 'language',
	covers: [],
	groups: [
		defineGroup({
			id: 'switch',
			name: 'Switch language',
			stage: I18nStage,
			state,
			steps: [
				{
					name: 'start in English',
					async run(ctx) {
						setLanguage('en');
						await ctx.tick();
						ctx.assertEqual('cancel', ctx.find('[data-key="cancel"]').textContent, 'Cancel');
					}
				},
				{
					name: 'pick Vietnamese from the picker',
					async run(ctx) {
						await ctx.click('.stage .langpick');
						const item = ctx.findAll('[role="menuitem"]').find((entry) => entry.textContent?.includes('Tiếng Việt'));
						ctx.assertNotNull('item', item);
						await ctx.click(item!);
						ctx.assertEqual('code', language(), 'vi');
						ctx.assertEqual('cancel', ctx.find('[data-key="cancel"]').textContent, 'Hủy');
						ctx.assertIs('button', ctx.find('[data-part="button"]').textContent?.includes('Hủy'));
					}
				},
				{
					name: 'parameters fill in',
					run(ctx) {
						ctx.assertIs('name', ctx.find('[data-key="greeting"]').textContent?.includes('Mai'));
					}
				},
				{
					name: 'back to English',
					async run(ctx) {
						setLanguage('en', { persist: true });
						await ctx.tick();
						ctx.assertEqual('cancel', ctx.find('[data-key="cancel"]').textContent, 'Cancel');
					}
				}
			]
		}),
		defineGroup({
			id: 'override',
			name: 'App strings',
			stage: I18nStage,
			state,
			steps: [
				{
					name: 'an app overrides a string',
					async run(ctx) {
						original = t('showcase.demo.greeting');
						addStrings('en', { showcase: { demo: { greeting: 'Welcome back, {name}' } } });
						ctx.state.name = 'Lan';
						await ctx.tick();
						ctx.assertEqual('greeting', ctx.find('[data-key="greeting"]').textContent, 'Welcome back, Lan');
					}
				},
				{
					name: 'put the string back',
					async run(ctx) {
						addStrings('en', { showcase: { demo: { greeting: original } } });
						await ctx.tick();
						ctx.assertEqual('greeting', ctx.find('[data-key="greeting"]').textContent, 'Hello, Lan');
					}
				},
				{
					name: 'a missing key reads as itself',
					run(ctx) {
						// built at run time, so the key check does not count it as a key that should exist
						const missing = ['showcase', 'demo', 'missing'].join('.');

						ctx.assertEqual('key', t(missing), missing);
					}
				}
			]
		})
	]
});
