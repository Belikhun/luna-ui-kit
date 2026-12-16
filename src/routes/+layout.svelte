<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { setupShowcase } from '$showcase/kit';
	import '$lib/styles/tokens.scss';
	import '$lib/styles/base.scss';
	import '$lib/fonts/AlbulaPro/AlbulaPro.css';
	import '$lib/fonts/FontAwesome/FontAwesome.css';
	import '$showcase/runner.scss';
	import { t } from '$lib';

	setupShowcase();

	let { children } = $props();
</script>

<svelte:head>
	<title>{t('showcase.title')}</title>
</svelte:head>

{@render children()}
