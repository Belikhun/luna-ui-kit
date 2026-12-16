<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

# luna-ui-kit

Svelte 5 components, styles and fonts for dark operator consoles: buttons, menus, dialogs, tables, charts, flash messages, the console frame with its side menu and breadcrumbs, and the strings for all of them in English and Vietnamese.

Showcase, with every component and its test scenes: https://belikhun.github.io/luna-ui-kit/

The library this repository used to hold is on the [`legacy`](https://github.com/Belikhun/luna-ui-kit/tree/legacy) branch.

## Install

Bun is the runtime: install, build and test with `bun`, never `node`, `npm` or `npx`.

The package is published to GitHub Packages, which needs a token with `read:packages`. Keep it in the environment only, never in a file:

```
gh auth refresh -s read:packages
export GITHUB_PACKAGES_TOKEN=$(gh auth token)
```

Point the `@belikhun` scope at GitHub Packages in your app's `bunfig.toml` (this names the variable; the token itself stays out of the repository):

```toml
[install.scopes]
"@belikhun" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_PACKAGES_TOKEN" }
```

```
bun add @belikhun/luna-ui-kit
```

`svelte` 5 is a peer dependency.

## Set up

`vite.config.ts`: the plugin copies the fonts into `static/` before anything serves or builds, and the SCSS hook gives every component style the kit's mixins.

```ts
import { sveltekit } from '@sveltejs/kit/vite';
import { lunaUiKit } from '@belikhun/luna-ui-kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [lunaUiKit(), sveltekit()],
	css: {
		preprocessorOptions: {
			scss: {
				loadPaths: ['node_modules/@belikhun/luna-ui-kit/dist/styles'],
				additionalData: `@use 'shared' as *;\n`
			}
		}
	}
});
```

`src/app.html` links the fonts (the plugin puts them there; add `/AlbulaPro/` and `/FontAwesome/` to `.gitignore`):

```html
<link rel="stylesheet" href="/AlbulaPro/AlbulaPro.css" />
<link rel="stylesheet" href="/FontAwesome/FontAwesome.css" />
```

`src/app.scss` starts with the tokens and the base element rules:

```scss
@use '@belikhun/luna-ui-kit/styles/tokens.scss';
@use '@belikhun/luna-ui-kit/styles/base.scss';
```

Configure the kit once, before anything renders (the root `+layout.svelte` or a module it imports). The prefix names every browser storage key the kit writes: table layouts under `<prefix>.table.<id>`, the language under `<prefix>:lang`, the side menu under `<prefix>.nav.collapsed`.

```ts
import { configureKit } from '@belikhun/luna-ui-kit';

configureKit({ storagePrefix: 'console', appTitle: 'Console' });
```

## Components

Import from the barrel or a deep path (`@belikhun/luna-ui-kit/components/Btn.svelte`). A few of the common ones:

```svelte
<script lang="ts">
	import { Btn, ConfirmModal, DataTable, Select, tooltip, Notify, withNotification, type Column } from '@belikhun/luna-ui-kit';

	interface Item { id: string; name: string; size: number }

	let { items }: { items: Item[] } = $props();
	let region = $state('east');
	let confirming = $state(false);

	const columns: Column[] = [
		{ id: 'name', label: 'Name', sortable: true },
		{ id: 'size', label: 'Size', sortable: true, align: 'right' }
	];

	async function save(): Promise<void> {
		await withNotification('Saving the settings', async () => {
			await fetch('/api/settings', { method: 'POST' });
		});
	}
</script>

<!-- primary fills and carries the rising triangles; an async onclick shows a spinner until it settles -->
<Btn variant="primary" icon="floppyDisk" onclick={save}>Save</Btn>
<Btn variant="danger" holdToConfirm={1} onconfirm={() => Notify.success('Deleted')}>Hold to delete</Btn>
<Btn variant="icon" icon="gear" title="Settings" href="/settings" />

<Select label="Region" bind:value={region} options={[{ value: 'east', label: 'East' }, { value: 'west', label: 'West' }]} />

<Btn variant="danger" onclick={() => (confirming = true)}>Delete</Btn>
<ConfirmModal
	bind:open={confirming}
	title="Delete the item"
	lead="Delete web-01 and its files?"
	confirmLabel="Delete"
	onconfirm={() => Notify.success('Deleted web-01')}
/>

<DataTable tableId="items" {columns} rows={items} getId={(item) => item.id} selectable="multi">
	{#snippet cell(item, column)}
		{#if column === 'name'}{item.name}{:else}{item.size}{/if}
	{/snippet}
</DataTable>

<span class="info-trigger" use:tooltip={{ content: 'Shown by the kit tooltip, never a native title' }}>Why?</span>
```

The console frame takes a nav table and renders the top bar, breadcrumbs, the side menu (collapsible, remembered, every icon still shown and named when collapsed), the content with the flash cards, and the status bar:

```svelte
<script lang="ts">
	import { page } from '$app/state';
	import { activeItem, buildCrumbs, ConsoleShell, type NavSection } from '@belikhun/luna-ui-kit';

	let { children } = $props();

	const nav: NavSection[] = [
		{ title: 'Build', items: [{ label: 'Projects', href: '/projects', icon: 'folder' }] },
		{ title: 'Run', items: [{ label: 'Apps', href: '/apps', icon: 'cube' }] }
	];

	const crumbs = $derived(buildCrumbs({
		pathname: page.url.pathname,
		routeId: page.route.id,
		root: { label: 'Console', href: '/' },
		pageRoutes: new Set(['/projects', '/apps', '/apps/[app]'])
	}));
</script>

<ConsoleShell {nav} active={activeItem(nav, page.url.pathname)} {crumbs} navTitle="Console">
	{@render children()}
</ConsoleShell>
```

Every scrolling area is a `ScrollableContainer`: overlay thumbs, an eased wheel, and a wheel at the edge that moves the page on. The box that clips is `overflow: hidden` and the container fills it; `bind:controller` reads and moves the position. A native `overflow: auto` is not used anywhere (GUIDELINES, G1a):

```svelte
<div class="list">
	<ScrollableContainer class="fill" bind:controller={scroller}>
		{#each rows as row (row.id)}<p>{row.name}</p>{/each}
	</ScrollableContainer>
</div>
<Btn onclick={() => scroller?.toBottom()}>Newest</Btn>

<style lang="scss">
	.list {
		display: flex;
		height: 20rem;
		overflow: hidden;

		> :global(.fill) {
			flex: 1;
			min-height: 0;
		}
	}
</style>
```

Every component, with its props in use, is in the showcase; `GUIDELINES.md` says how a screen uses them.

## Strings and languages

Every string the kit shows is a key under `kit.*` in `lang/en.json` and `lang/vi.json`. Reword one, or add an app's own strings, with `addStrings`; switch with `setLanguage` (or drop in `LanguagePicker`):

```ts
import { addStrings, onLanguage, setLanguage, t } from '@belikhun/luna-ui-kit';

addStrings('en', { kit: { table: { emptyTitle: 'Nothing here yet' } }, app: { hello: 'Hello, {name}' } });
setLanguage('vi', { persist: true });
t('app.hello', { name: 'Mai' });
onLanguage((code) => console.log('now', code));
```

A status word an app adds goes through `registerStatusTones` plus a `kit.status.<word>` string.

## Theming, fonts and icons

The kit is dark only, with print tokens for printed pages. Colours, borders, control metrics, the z-index scale and the frame sizes are CSS custom properties on `:root` in `styles/tokens.scss` (`--bg-body`, `--bg-panel`, `--text`, `--text-secondary`, `--link`, `--primary`, `--success`, `--warning`, `--error`, `--info`, `--chart-1` to `--chart-8`, `--control-h`, `--hairline`, `--focus-ring`, `--z-*`, `--nav-w`, and more). Override any of them on `:root` after the `@use`:

```scss
:root {
	--primary: #4fb3ff;
	--primary-hover: #7cc6ff;
	--primary-text: #001526;
}
```

Fonts are Albula Pro for text and Font Awesome Pro for icons. `Icon` and every `icon` prop take a camelCase glyph name from `fonts/FontAwesome/FontAwesome.css` (`<Icon name="circleCheck" />`). To add one, map its name to a codepoint in that file and send the change here.

## Development

See `docs/development.md` (working on the kit, trying a change in an app with `LUNA_UI_KIT_DEV`, releasing), `docs/testing.md` (unit tests, scenes, the headless run), `docs/style.md` and `GUIDELINES.md`.

## Licence

MIT, see `LICENSE`. The font files under `src/lib/fonts` keep their own licences.
