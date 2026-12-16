<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<p align="center">
	<img src="https://github.com/Belikhun/luna-ui-kit/raw/main/docs/banner.svg" alt="luna-ui-kit">
</p>

<p align="center">
	<b>The Svelte 5 components behind the luna projects</b><br>
	<a href="https://belikhun.github.io/luna-ui-kit/">Live showcase</a> ·
	<a href="docs/setup.md">Install</a> ·
	<a href="#components">Components</a> ·
	<a href="docs/testing.md">Testing</a>
</p>

```sh
bun add @belikhun/luna-ui-kit
```

The old library is on the [`legacy`](https://github.com/Belikhun/luna-ui-kit/tree/legacy) branch.

## Components

Import from the barrel, or a deep path such as `@belikhun/luna-ui-kit/components/Btn.svelte`.

### Buttons

<img src="https://github.com/Belikhun/luna-ui-kit/raw/main/docs/readme/buttons.webp" alt="Button variants, colours and states" width="100%">

```svelte
<Btn variant="primary" icon="plus" onclick={create}>Create</Btn>
<Btn variant="primary" color="pink">pink</Btn>
<Btn href="https://example.com" external icon="arrowUpRightFromSquare">External</Btn>
<Btn variant="primary" onclick={save}>Async</Btn> <!-- spins until the promise settles -->
<Btn variant="danger" holdToConfirm={1} onconfirm={remove} icon="trash">Hold to delete</Btn>
```

### Inputs

<img src="https://github.com/Belikhun/luna-ui-kit/raw/main/docs/readme/inputs.webp" alt="Checkboxes, toggles, slider, search, segmented control and selects" width="100%">

```svelte
<Checkbox checked={accept} label="Accept" onchange={(checked) => (accept = checked)} />
<Toggle checked={autoRestart} label="Auto restart" onchange={(checked) => (autoRestart = checked)} />
<Slider label="Delay" min={100} max={5000} step={100} bind:value={delay} format={(ms) => `${ms} ms`} />
<SearchInput bind:value={query} placeholder="Find resources" />
<SegmentedControl options={views} value={view} label="View" onchange={(id) => (view = id)} />
```

<img src="https://github.com/Belikhun/luna-ui-kit/raw/main/docs/readme/select.webp" alt="An open searchable select" width="100%">

```svelte
<Select label="Searchable" bind:value={region} options={regions} searchable />
<MultiSelect label="Regions" bind:value={picked} options={regions} />
```

### Menus

<img src="https://github.com/Belikhun/luna-ui-kit/raw/main/docs/readme/menus.webp" alt="An open dropdown and a context menu" width="100%">

```svelte
<Dropdown label="Actions" items={[
	{ label: 'Start', icon: 'play', action: start },
	{ divider: true, label: '' },
	{ label: 'Delete', icon: 'trash', danger: true, action: remove }
]} />

<ContextMenu bind:this={menu} items={context} header="Item" />
<div oncontextmenu={(event) => menu.openAt(event.clientX, event.clientY)}>…</div>
```

### Dialogs

<img src="https://github.com/Belikhun/luna-ui-kit/raw/main/docs/readme/dialogs.webp" alt="A confirm dialog" width="100%">

<img src="https://github.com/Belikhun/luna-ui-kit/raw/main/docs/readme/wizard.webp" alt="A wizard on its first step" width="100%">

```svelte
<ConfirmModal bind:open={confirming} title="Delete this item?" lead="It goes for good."
	notes={['Its files are removed.']} confirmLabel="Delete" danger onconfirm={remove} />

<Wizard title="Create a page" submitLabel="Create" steps={[
	{ id: 'name', label: 'Name', description: 'What to call it', blocked: name ? undefined : 'Give it a name first' },
	{ id: 'region', label: 'Region' },
	{ id: 'review', label: 'Review' }
]} bind:step onsubmit={create} />
```

### Tables

<img src="https://github.com/Belikhun/luna-ui-kit/raw/main/docs/readme/table.webp" alt="A resource table with search, filters, status badges and paging" width="100%">

```svelte
<ResourceTable tableId="items" {columns} {rows} getId={(row) => row.id} {filters} bind:search noun="items">
	{#snippet cell(row, column)}
		{#if column === 'state'}<StatusBadge state={row.state} />{:else}{row[column]}{/if}
	{/snippet}
</ResourceTable>
```

Column widths, order and visibility are saved per `tableId`. `DataTable` is the same table without the toolbar.

### Status

<img src="https://github.com/Belikhun/luna-ui-kit/raw/main/docs/readme/status.webp" alt="Status badges in every tone" width="100%">

<img src="https://github.com/Belikhun/luna-ui-kit/raw/main/docs/readme/bars.webp" alt="Progress bars" width="100%">

```svelte
<StatusBadge state="running" />
<StatusBadge state="running" label="Two checks" detail={['Ping answers', { state: 'warning', label: 'Disk', detail: '82% used' }]} />
<ProgressBar value={82} color="auto" warningZone={80} left="Disk" />
<ProgressBar value={3} max={5} segmented left="Steps" />
```

### Messages

<img src="https://github.com/Belikhun/luna-ui-kit/raw/main/docs/readme/flash.webp" alt="Inline flash messages" width="100%">

```svelte
<Flash kind="warning" dismiss={hide}>A warning message sits inline in a page.</Flash>

<script>
	Notify.success('Saved the settings');
	await withNotification('Building the image', async () => build());
</script>
```

### Progress

<img src="https://github.com/Belikhun/luna-ui-kit/raw/main/docs/readme/progress-tree.webp" alt="Two progress trees, one mid-flight and one failed" width="100%">

<img src="https://github.com/Belikhun/luna-ui-kit/raw/main/docs/readme/progress-card.webp" alt="A flash card following a deploy" width="100%">

```ts
const root = new ProgressReporter('Deploy');
const build = root.child('Build');
const ship = root.child('Ship', 2);

const card = progressFlash(root, 'Deploying web');  // the card follows every report
build.complete('built in 12 s');
ship.info(0.4, 'layer 2 of 5');
card.succeed({ message: 'Deployed web' });
```

```svelte
<ProgressTree root={job.progress} state="running" label="Deploy steps" />  <!-- a snapshot from the server -->
```

### Charts

<img src="https://github.com/Belikhun/luna-ui-kit/raw/main/docs/readme/chart.webp" alt="A time series chart in a panel" width="100%">

<img src="https://github.com/Belikhun/luna-ui-kit/raw/main/docs/readme/calendar.webp" alt="A calendar graph of a year of activity" width="100%">

```svelte
<ChartPanel title="Usage">
	<TimeSeriesChart series={[cpu, memory]} {styles} label="Usage" mode="area" threshold={{ value: 80, label: 'Limit' }} />
</ChartPanel>

<CalendarGraph points={days} legend />  <!-- points: { at: epochMs, value }[] -->
```

`StatTile`, `StackedBars`, `MiniSpark`, `DistributionBar` and `RankedList` are in the showcase.

### Pages

<img src="https://github.com/Belikhun/luna-ui-kit/raw/main/docs/readme/detail.webp" alt="A page header, tabs and a panel with an info grid" width="100%">

```svelte
<PageHeader title="Items" count={12} description="Items in this account." />
<Tabs {tabs} bind:active />
<Panel title="Summary" count={5} collapsible>
	<InfoGrid cells={[
		{ label: 'Name', value: 'web-01', style: 'heading' },
		{ label: 'Address', value: '10.1.2.3', copyable: true, style: 'mono' },
		{ label: 'Created', time: created }
	]} columns={[3, 2, 1]} />
</Panel>
```

### Console frame

<img src="https://github.com/Belikhun/luna-ui-kit/raw/main/docs/readme/shell.webp" alt="The console frame with side menu, breadcrumbs and status bar" width="100%">

```svelte
<ConsoleShell {nav} active={activeItem(nav, page.url.pathname)} {crumbs} navTitle="Console">
	{@render children()}
</ConsoleShell>
```

The side menu folds down to its icons and stays folded on the next visit. Scrolling areas use `ScrollableContainer` instead of a native `overflow: auto` ([GUIDELINES](https://github.com/Belikhun/luna-ui-kit/blob/main/GUIDELINES.md), G1a).

## Strings, theme and icons

```ts
addStrings('en', { kit: { table: { emptyTitle: 'Nothing here yet' } }, app: { hello: 'Hello, {name}' } });
setLanguage('vi', { persist: true });
t('app.hello', { name: 'Mai' });
```

```scss
:root {
	--primary: #4fb3ff; // every colour, size and z-index is a token in styles/tokens.scss
}
```

Text is set in Albula Pro and the icons are Font Awesome Pro. `<Icon name="circleCheck" />` takes a camelCase name from `fonts/FontAwesome/FontAwesome.css`.

## Development

[`docs/setup.md`](https://github.com/Belikhun/luna-ui-kit/blob/main/docs/setup.md) · [`docs/development.md`](https://github.com/Belikhun/luna-ui-kit/blob/main/docs/development.md) · [`docs/testing.md`](https://github.com/Belikhun/luna-ui-kit/blob/main/docs/testing.md) · [`docs/style.md`](https://github.com/Belikhun/luna-ui-kit/blob/main/docs/style.md) · [`GUIDELINES.md`](https://github.com/Belikhun/luna-ui-kit/blob/main/GUIDELINES.md)

## Licence

MIT, see [`LICENSE`](https://github.com/Belikhun/luna-ui-kit/blob/main/LICENSE). The fonts under `src/lib/fonts` keep their own licences.
