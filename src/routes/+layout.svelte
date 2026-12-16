<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import '$showcase/kit';
	import '$lib/styles/tokens.scss';
	import '$lib/styles/base.scss';
	import '$lib/fonts/AlbulaPro/AlbulaPro.css';
	import '$lib/fonts/FontAwesome/FontAwesome.css';
	import '$showcase/runner.scss';
	import { browser } from '$app/environment';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { ConsoleShell, LanguagePicker, t, type Crumb, type NavItem, type NavSection } from '$lib';
	import { SCENES } from '$showcase/scenes';
	import pkg from '../../package.json';

	let { children } = $props();

	const home = resolve('/');

	// the query is read only in the browser: the page is prerendered once, for every scene
	const sceneId = $derived(browser ? page.url.searchParams.get('scene') ?? SCENES[0]?.id ?? '' : '');

	const nav: NavSection[] = $derived([
		{
			title: t('showcase.sections.scenes'),
			items: SCENES.map((scene) => ({
				label: t(scene.name),
				href: `${home}?scene=${scene.id}`,
				icon: scene.icon,
				attrs: { 'data-scene': scene.id }
			}))
		}
	]);

	const active: NavItem | null = $derived(nav[0]?.items.find((item) => item.attrs?.['data-scene'] === sceneId) ?? null);

	const crumbs: Crumb[] = $derived([
		{ label: t('showcase.title'), href: home },
		{ label: active?.label ?? '', href: '' }
	]);
</script>

<svelte:head>
	<title>{t('showcase.title')}</title>
</svelte:head>

<ConsoleShell {nav} {active} {crumbs} navTitle={t('showcase.navTitle')} homeHref={home}>
	{#snippet brand()}
		<a class="brand" href={home}><b>luna-ui-kit</b></a>
	{/snippet}
	{#snippet statusEnd()}
		<LanguagePicker />
		<span class="version">{t('showcase.footer', { version: pkg.version })}</span>
	{/snippet}
	{@render children()}
</ConsoleShell>

<style lang="scss">
	.brand {
		color: #fff;
		font-size: 1rem;
		text-decoration: none;

		&:hover {
			text-decoration: none;
		}
	}

	.version {
		color: var(--text-secondary);
	}
</style>
