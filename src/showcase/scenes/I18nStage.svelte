<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { Btn, language, LanguagePicker, t } from '$lib';
	import type { I18nState } from './i18n.scene';

	let { state = $bindable() }: { state: I18nState } = $props();
</script>

<div class="stage">
	<div class="row">
		<LanguagePicker placement="bottom" />
		<span data-part="code">{language()}</span>
	</div>

	<dl data-part="words">
		<dt>kit.common.cancel</dt>
		<dd data-key="cancel">{t('kit.common.cancel')}</dd>
		<dt>kit.common.dismiss</dt>
		<dd data-key="dismiss">{t('kit.common.dismiss')}</dd>
		<dt>showcase.demo.greeting</dt>
		<dd data-key="greeting">{t('showcase.demo.greeting', { name: state.name })}</dd>
	</dl>

	<div data-part="button">
		<Btn icon="close">{t('kit.common.cancel')}</Btn>
	</div>
</div>

<style lang="scss">
	.stage {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.row {
		display: flex;
		align-items: center;
		gap: 1rem;
	}

	dl {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: 0.375rem 1.5rem;
		margin: 0;

		dt {
			font-family: var(--font-mono);
			color: var(--text-secondary);
		}

		dd {
			margin: 0;
		}
	}
</style>
