// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { defineGroup, defineScene } from '../framework/types';
import DialogsStage from './DialogsStage.svelte';

/** What the dialogs stage renders from. */
export interface DialogsState {
	modal: boolean;
	confirm: boolean;
	confirmed: number;
	wizard: boolean;
	wizardStep: number;
	pageStep: number;
	created: number;
	name: string;
	image: number | null;
}

const state = (): DialogsState => ({
	modal: false,
	confirm: false,
	confirmed: 0,
	wizard: false,
	wizardStep: 0,
	pageStep: 0,
	created: 0,
	name: '',
	image: null
});

function opener(ctx: { findAll(selector: string): HTMLElement[] }, label: string): HTMLElement {
	const found = ctx.findAll('[data-part="openers"] .btn').find((button) => button.textContent?.includes(label));

	if (!found) {
		throw new Error(`no opener "${label}"`);
	}

	return found;
}

export default defineScene({
	id: 'dialogs',
	name: 'showcase.scene.dialogs',
	icon: 'window',
	covers: ['Modal', 'ConfirmModal', 'WizardModal', 'Wizard', 'InfoPopover', 'ImageViewer'],
	groups: [
		defineGroup({
			id: 'modal',
			name: 'Modal',
			stage: DialogsStage,
			state,
			steps: [
				{
					name: 'open the modal',
					async run(ctx) {
						const button = opener(ctx, 'Open modal');

						button.focus();
						await ctx.click(button);
						ctx.assertEqual('role', ctx.find('[role="dialog"]').getAttribute('aria-modal'), 'true');
					}
				},
				{
					name: 'focus moves into the dialog',
					async run(ctx) {
						await ctx.wait(50);
						ctx.assertIs('inside', ctx.find('[role="dialog"]').contains(document.activeElement));
					}
				},
				{
					name: 'tab stays inside the dialog',
					trusted: true,
					async run(ctx) {
						for (let index = 0; index < 4; index += 1) {
							await ctx.press('Tab');
						}

						ctx.assertIs('inside', ctx.find('[role="dialog"]').contains(document.activeElement));
					}
				},
				{
					name: 'escape closes it and focus returns to the opener',
					async run(ctx) {
						await ctx.press('Escape');
						await ctx.wait(50);
						ctx.assertIs('closed', !ctx.state.modal);
						ctx.assertEqual('focus', document.activeElement, opener(ctx, 'Open modal'));
					}
				}
			]
		}),
		defineGroup({
			id: 'confirm',
			name: 'Confirm modal',
			stage: DialogsStage,
			state,
			steps: [
				{
					name: 'cancel does nothing',
					async run(ctx) {
						await ctx.click(opener(ctx, 'Delete'));

						const cancel = ctx.findAll('[role="dialog"] .btn').find((button) => button.textContent?.includes('Cancel'));

						await ctx.click(cancel!);
						ctx.assertEqual('confirmed', ctx.state.confirmed, 0);
						ctx.assertIs('closed', !ctx.state.confirm);
					}
				},
				{
					name: 'confirm runs the verb',
					async run(ctx) {
						await ctx.click(opener(ctx, 'Delete'));

						const confirm = ctx.findAll('[role="dialog"] .btn.danger, [role="dialog"] .btn.primary').find((button) => button.textContent?.includes('Delete'));

						ctx.assertNotNull('confirm button', confirm);
						await ctx.click(confirm!);
						ctx.assertEqual('confirmed', ctx.state.confirmed, 1);
					}
				}
			]
		}),
		defineGroup({
			id: 'wizard',
			name: 'Wizards',
			stage: DialogsStage,
			state,
			steps: [
				{
					name: 'next is blocked until the step is filled',
					async run(ctx) {
						await ctx.click(opener(ctx, 'Create in steps'));

						const next = ctx.findAll('[role="dialog"] .btn.primary')[0] as HTMLButtonElement | undefined;

						ctx.assertIs('blocked', next?.disabled);
					}
				},
				{
					name: 'fill the name and walk to the end',
					async run(ctx) {
						await ctx.type('[role="dialog"] input', 'demo');

						for (let index = 0; index < 3; index += 1) {
							await ctx.click(ctx.findAll('[role="dialog"] .btn.primary')[0]!);
						}

						ctx.assertEqual('created', ctx.state.created, 1);
					}
				},
				{
					name: 'the page wizard shows its rail',
					run(ctx) {
						ctx.assertIs('rail', ctx.findAll('[data-part="wizard"] li').length >= 3);
					}
				}
			]
		}),
		defineGroup({
			id: 'popovers',
			name: 'Popovers and images',
			stage: DialogsStage,
			state,
			steps: [
				{
					name: 'the info popover opens on click',
					async run(ctx) {
						await ctx.click('[data-part="openers"] .info-trigger');
						ctx.assertEqual('expanded', ctx.find('[data-part="openers"] .info-trigger').getAttribute('aria-expanded'), 'true');
					}
				},
				{
					name: 'the image viewer opens and steps with the arrows',
					async run(ctx) {
						await ctx.click(opener(ctx, 'View images'));
						await ctx.press('ArrowRight');
						ctx.assertEqual('index', ctx.state.image, 1);
					}
				},
				{
					name: 'escape closes the viewer',
					async run(ctx) {
						await ctx.press('Escape');
						ctx.assertEqual('index', ctx.state.image, null);
					}
				}
			]
		})
	]
});
