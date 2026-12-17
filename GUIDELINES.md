<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

# UI and UX guidelines

How a screen built on `@belikhun/luna-ui-kit` looks and behaves. Every console on the kit follows these rules, so a person who knows one console knows them all.

- Spacing, widths and the page frame are in [docs/layout.md](docs/layout.md). This document does not repeat them: layout.md wins for layout, this document for behaviour.
- Component props are in the components' own JSDoc and in the showcase.
- Each rule has an id (`T3`, `F2`). Quote it in reviews.
- **Gap** marks something the kit cannot do yet. Do not build a local substitute in an app; raise it against the kit.

Every example imports from `@belikhun/luna-ui-kit`. App keys in the examples live under `app.*`.

Bun is the runtime: a console on the kit installs, builds and tests with `bun` and `bunx --bun`, never `node`, `npm` or `npx`.

## 1. Ground rules

- **G1. Build from the components.** Every button is a `Btn` (or `SplitBtn`, `Dropdown`, `ButtonGroup`), every section a `Panel`, every table a `DataTable` or `ResourceTable`, every dialog a `Modal`, `ConfirmModal` or `WizardModal`, every spinner a `Spinner`, every state a `StatusBadge`, every scrolling area a `ScrollableContainer`. No hand-written `<button>`, `<table>`, `overflow: auto` box, spinner or badge in a screen. Why: a hand-rolled control misses the focus ring, the keyboard, the 1.75rem control height and the console's colours, and a native scroll box breaks the page's scrolling: the page's eased wheel stops dead over it, it never hands the wheel back at its edge, and its scrollbar takes width the layout did not plan for.
- **G1a. Scrolling goes through `ScrollableContainer`.** `overflow`, `overflow-x` and `overflow-y` are never `auto` or `scroll` in the kit or in a screen: the box that clips is `overflow: hidden` and holds a `ScrollableContainer` that fills it (`flex: 1; min-height: 0`). A nested scroller keeps `scrollout` on so a wheel at its edge moves the page; a dropdown, a popover or a menu turns it off. A strip meant to be scrolled sideways (tabs, a step rail, a calendar) is `horizontal`; a row that only overflows on a narrow screen (chips, a segmented control) is not, so a vertical wheel over it keeps moving the page and Shift+wheel moves the row. Read and set the position through `bind:controller` (`controller.content`, `scrollIntoView`, `toBottom`), never `document.querySelector`. The one exception is a third-party widget that owns its own viewport (a code editor, a terminal); its wrapper is `overflow: hidden` and says why in a comment. The kit's tests fail on any other `auto` or `scroll`.
- **G2. Missing option: extend the component.** When a component lacks what a screen needs, add the prop to the kit and use it. Never copy a component into an app to change it.
- **G3. One screen, one job.** A screen is one of the page types in layout.md: list, dashboard, detail, form, stepped form. If a screen does not fit one, split it.
- **G4. Tokens only.** Colours are the kit's tokens (`var(--success)`, `var(--text-secondary)`, `var(--border-divider)`), lengths are `rem` on the scale in [docs/style.md](docs/style.md), a one-pixel rule is `var(--hairline)`. No hex colour and no `px` in a screen's styles. The exception is a preview of something that is not the console (an email, a phone frame).
- **G5. Every string is a language key** in both `en` and `vi`, with the same keys and placeholders (W1).
- **G6. Check both widths.** 1440 and 1920 wide, and 390 without sideways scroll. The kit is dark only; a report page that prints also checks `data-theme="print"`.

## 2. Page structure

A screen is a flow of blocks, in this order. Leave out what the screen does not need; never reorder.

1. `PageHeader`
2. `OverviewBar` (one per screen)
3. `Tabs`
4. Panels, grids, the form or the wizard

Messages about the whole screen are not in the flow at all: they go to the Flashbar (F1).

- **P1. Every screen starts with `PageHeader`**, never a hand-written `<h1>`. It places the count, the Info link and the action bar the same way on every screen.
- **P2. The title is the screen's name** as it reads in the side menu, in the same words. A detail screen's title is the record's name. `count` is the number of rows the list holds, not the page size.
- **P3. The description is one or two plain sentences** saying what the screen is for. Longer help goes behind `info`. A line that holds markup (a clickable date) passes `description` as a snippet.
- **P4. A detail screen puts the record's state beside its title** in `extra`: `{#snippet extra()}<StatusBadge state={item.state} />{/snippet}`.
- **P5. A list is one `Panel flush` holding one `ResourceTable`.** Two lists on a screen are two tabs, not two stacked tables.
- **P6. Tabs keep their place in the address** (`?tab=`), so a reload or a shared link opens the same tab: give each tab an `href`. The first tab needs no parameter.

```svelte
<PageHeader title={t('app.items.title')} count={rows.length} description={t('app.items.description')} info={t('app.items.info')}>
	{#snippet actions()}
		<RefreshControl onrefresh={load} lastUpdated={loadedAt} {loading} storageKey="app.items" />
		<Dropdown label={t('app.common.actions')} disabled={chosen.length === 0} header={t('app.common.selected', { count: chosen.length })} menu={itemActions(chosen)} />
		<Btn icon="fileImport" onclick={openImport}>{t('app.items.import')}</Btn>
		<Btn variant="primary" icon="plus" href="/items/new">{t('app.items.create')}</Btn>
	{/snippet}
</PageHeader>

<Panel flush>
	<ResourceTable tableId="app.items" {columns} {rows} getId={(item: Item) => item.id} cell={itemCell} selectable="multi" bind:selected {rowActions} rowLabel={(item: Item) => item.name} noun={t('app.items.noun')} {loading} />
</Panel>
```

## 3. The action bar

- **H1. A screen's verbs live in `PageHeader`'s `actions`**, left to right: `RefreshControl`, the Actions `Dropdown` for the main table's selection, screen-wide controls and operations (period, import, export, settings), the creating action last. The order is fixed, so the same control is in the same place on every screen.
- **H2. The table carries no screen verbs.** A table's toolbar is search and filters on the left, pager and column gear on the right. Create, import, export and reload never sit in the table's toolbar.
- **H3. One primary button.** The creating action is the only `variant="primary"` button in the bar. Everything else is a plain `Btn` or a `Dropdown`. A detail screen's primary is its Edit button.
- **H4. Unavailable is disabled with the reason, never hidden.** `Btn`, `Dropdown` and `SplitBtn` say why in `title`, shown by the kit tooltip; a menu item says it in `hint`. Why: a control that disappears leaves the reader unsure it ever existed.
- **H5. A control that changes what the screen shows** (a period `Dropdown`, a `SegmentedControl` view switch) is a screen-wide control: it goes after `RefreshControl` and the Actions dropdown, never before them.
- **H6. More than four buttons means a menu.** Fold secondary operations into a `Dropdown`, or a `SplitBtn` on the primary.
- **H7. A panel's own verbs go in that `Panel`'s `actions`**, with the same order rule, when they act only on that panel (a secondary table on a detail screen).

## 4. Panels and sections

- **S1. A panel has a title** unless it is the only panel on the screen (a list's table). Sentence case, no trailing colon.
- **S2. Groups inside a panel are sections with a heading**, not panels inside panels. A hairline under the heading belongs to a grid of figures only; a section holding a chart, a table or a code block goes without it, since the display has its own edges.
- **S3. Facts about one record are an `InfoGrid`**: label above value, ids `copyable`, links through `href`, moments through `time`. Never a two-column table, never `<b>Label:</b> value` lines.
- **S4. A value that can be copied is a `CopyValue`** (or an `InfoGrid` cell with `copyable`; a resource id is a `ResourceIdValue`). Ids, keys, tokens, URLs and codes are always copyable.
- **S5. A panel read on demand** is `collapsible`; one that holds a scroller or an editor rather than a document is `fill`.

## 5. Tables

Column order, widths, alignment and cell content are in layout.md, "Tables". These rules add behaviour.

- **T1. No action column, ever.** No trailing column of buttons, no icon-button column, no "View" link column. Row verbs live only in the row's context menu (`rowActions`), which the Actions dropdown also opens (A3). Why: a button per row repeats one control by the row count, takes width from the data, and puts a destructive click one mis-scroll away.
- **T2. In-place edits are not actions.** A per-row `Toggle` that changes a value belongs in that value's column.
- **T3. `tableId` on every table**, unique in the app (`'app.items'`), so column, density, page size and sort preferences persist. Never change it afterwards (X5).
- **T4. The name cell links to the detail screen.** A row click (`onRowClick`) may also open the record, as a screen or a `DetailPanel`; it never runs a verb. The link is still required: it is the keyboard's way in and it opens in a new tab. Rows that open like folders use `onRowDblClick`.
- **T5. Search says what it finds.** `searchPlaceholder` names the fields: "Search by name or email".
- **T6. Filters are `filters` groups** on the toolbar (`TableFilterGroup`). A group's first option is "any" and has no `match`. Do not build filter controls outside the table.
- **T7. Load the whole list** and let the table search, sort and page. A list too long for that reads further when `onpagechange` reports the last page. A bounded slice (the latest 1,000) says so in the screen's description.
- **T8. Density, columns and page size are the reader's choice** (the column gear). Do not force compact rows or hide the gear to fix a layout.
- **T9. `rowDim` de-emphasises, it does not disable.** A dimmed row keeps its checkbox and its menu, because the verb that fixes it is in that menu. `rowLocked` is for rows no verb can touch.
- **T10. The left side of the toolbar is never empty.** Search and filters usually fill it. A table with neither (a `DataTable`, or `ResourceTable searchable={false}` without `filters`) puts something there through `toolbar`, in this order of preference: a search box wired to the server (`SearchInput`); quick filters (a `SegmentedControl` or `Select`); at least the count or the selection state. Why: a bar with controls only on the right reads as a broken or half-loaded table.

```svelte
<DataTable tableId="app.import.rows" {columns} {rows} getId={(row: ImportRow) => String(row.line)} cell={rowCell}>
	{#snippet toolbar()}
		<span class="dim">{t('app.import.rowCount', { count: rows.length })}</span>
	{/snippet}
</DataTable>
```

## 6. Selection, context menus and bulk actions

- **A1. Declare the verbs once, over a selection**: `itemActions(rows: Item[]): ContextMenuItem[]`. The row menu and the Actions dropdown both call it, so they list the same verbs in the same order. `menuGroups` joins the groups with one divider each and drops the empty ones.

```ts
function itemActions(rows: Item[]): ContextMenuItem[] {
	const one = rows.length === 1
		? rows[0]
		: undefined;
	const toStop = rows.filter((row) => row.running);

	return menuGroups(
		[{ label: t('app.common.view'), icon: 'eye', disabled: !one, hint: one ? undefined : t('app.common.pickOne'), action: () => goto(`/items/${one!.id}`) }],
		[{ label: t('app.items.stop', { count: toStop.length }), icon: 'ban', color: 'warning', disabled: toStop.length === 0, hint: toStop.length ? undefined : t('app.items.allStopped'), action: () => stop(toStop) }],
		[{ label: t('app.common.delete'), icon: 'trash', color: 'danger', action: () => askDelete(rows) }]
	);
}

// a right-clicked row inside the selection acts on the whole selection
const rowActions = (row: Item): ContextMenuItem[] => itemActions(selected.has(row.id) && chosen.length > 1 ? chosen : [row]);
```

- **A2. Every normal table has selectable rows**: `selectable="multi"` and `bind:selected`. Use `selectable="single"` (drawn as a radio) only when every verb takes exactly one target. Only a small table that just displays information (a breakdown in a dashboard panel, a preview in a dialog; no verbs, no paging) leaves selection out. A table with `rowActions` never does.
- **A3. Every table with verbs has an Actions dropdown** that opens the same menu as the right-click, for the current selection. Why: on a touch screen there is no right-click. The main table's sits in `PageHeader` (H1); a secondary table's sits in its `Panel`'s `actions`. Both are fed by the same function as `rowActions`.
- **A4. Selection gestures are the table's**: a tick adds or removes a row, a click selects one row, a right-click outside the selection moves the selection to that row. Do not add your own.
- **A5. Menu order**: open, state, change, copy, remove, with a divider between groups. Destructive items carry `color: 'danger'`.
- **A6. Every menu item has an icon and a verb label** ("Stop", "Download key"). A bulk verb's label carries its count when it applies to only part of the selection ("Stop 3").
- **A7. A verb that cannot run stays listed, `disabled` with a `hint`**: "Pick a single item", "Already stopped". Never remove it from the menu.
- **A8. A bulk verb acts only on the rows it applies to** and reports once. Run every target, keep going past failures, reload once, then raise one flash: success with the count, or an error listing each failed target with its reason.
- **A9. A menu heading carries only useful information.** `rowLabel` is the row's name, a file's name and size; the Actions dropdown's `header` is "3 selected". Never a bare id.
- **A10. The Actions dropdown is `disabled` while nothing is selected** and comes alive with the first row.

## 7. Confirmations and destructive actions

- **C1. Every destructive verb confirms through `ConfirmModal`.** Never `window.confirm` (X1), never a hand-built dialog.
- **C2. Confirm what cannot be undone or costs the user**: delete, revoke, rotate, reset, send to real people, overwrite. Do not confirm what a second click undoes (enable, disable, pause).
- **C3. The dialog names the thing.** `title` is the verb and the kind ("Delete item"), `lead` is the question with the record's name ("Delete web-01?"), `notes` are the consequences worth reading, `confirmLabel` repeats the verb ("Delete"). Never "Are you sure?", never "OK" or "Yes".
- **C4. The confirming button is red** (`danger`, the default) for a destructive verb and primary (`danger={false}`) for a heavy but harmless one (send, publish).
- **C5. A bulk confirmation lists what it will touch**: the names when there are few, the count when there are many. A delete that cascades states the cascade in `notes`.
- **C6. After the verb, say what happened** with a flash (F2) and leave the user somewhere that still exists: deleting from a detail screen returns to the list.
- **C7. A secret shown once** sits in a `Modal` with `dismissable={false}` and a Done button as its only way out.

```svelte
<ConfirmModal bind:open={asking} title={t('app.items.deleteTitle')} lead={t('app.items.deleteLead', { name: item.name })} notes={[t('app.items.deleteNote')]} confirmLabel={t('app.common.delete')} onconfirm={remove} />
```

## 8. Refresh and live data

- **R1. Every screen that shows server data has a `RefreshControl`**, first in the action bar, with `onrefresh`, `lastUpdated`, `loading` and a `storageKey`. Create and edit forms are the exception.
- **R2. The stamp is relative** ("5 min ago") and counts on its own; the full date is one click away. This is `RefreshControl`'s behaviour; do not print your own "Updated at" text.
- **R3. `lastUpdated` is the last successful load.** A failed reload keeps the old stamp and the old data, and raises an error flash. Keep the flash's handle and update it on the next failure, so auto-refresh never stacks identical errors; close it when a load succeeds.
- **R4. `onrefresh` returns the load's promise**, so the icon spins until it settles and the timer never stacks loads.
- **R5. Hard rule: a timed refresh is passive.** Anything that reloads on a timer (`RefreshControl`'s interval, which calls `onrefresh({ passive: true })`, a screen's own `setInterval`, a poll, a stream catching up) updates what is already drawn, in place, and changes nothing else. It must not:
  - show a placeholder, ghost rows, a spinner or "Loading" text, or disable a control;
  - clear or reset data that is on screen (`rows = []`, `loaded = false`, a chart status back to `'loading'`);
  - remount anything: no `{#key}` over data, no list keyed by object identity or by index, no `{#if loading}` that tears content down;
  - replay an intro animation or transition;
  - move the reader: selection, page, sort, filters, scroll position, focus, an open menu, tooltip, dropdown or side panel all survive it.

  Only the first load shows placeholders; a reload the reader asked for (`passive: false`) may spin the Refresh button, nothing more. The kit holds its half: `DataTable` and `ResourceTable` draw ghost rows only when they have no rows, `StatTile` keeps its value, `ChartPanel` keeps its last settled view (dimmed) through a `'loading'`, and `RefreshControl` keeps its button still and skips a tick while the last one runs or the tab is hidden. Why: a page that redraws itself every few seconds flickers, and throws away the row the reader selected, the menu they opened and the place they scrolled to.
- **R6. A reload keeps the reader's place**, passive or not: selection, page, sort, filters, the open tab, the open side panel, expanded rows and tree nodes, a `<details>` that was opened, an editor's text and cursor, and the scroll of every scrolling area survive it. Only a verb the reader chose (a new filter, "Discard changes", leaving the screen) resets any of these.
- **R7. Auto-refresh is the reader's choice**, remembered per `storageKey`. A screen never forces an interval.
- **R8. After a verb, reload once**, then report. Do not patch rows by hand and leave the stamp stale.
- **R9. A live stream shows its state** as a `StatusBadge` in the header's `extra` (running, paused, error), and batches its updates to one paint per frame.
- **R10. Long work reports progress in the Flashbar** (F8 to F11).
- **R11. Hard rule: a refresh never overwrites what the reader typed.** A form seeded from server data keeps two copies: the baseline it was seeded from and the fields the reader edits. A reload, passive or not, moves the baseline; a field takes the new server value only while it still equals the old baseline. Fields the reader changed stay as typed until they save or choose "Discard changes". The rest of the screen refreshes as usual around the form.

```ts
async function load(): Promise<void> {
	const next = await api<Settings>('/settings');

	for (const key of Object.keys(next) as Array<keyof Settings>) {
		if (!baseline || form[key] === baseline[key]) {
			form[key] = next[key];
		}
	}

	baseline = next;
	lastUpdated = Date.now();
}
```

- **R12. Hard rule: a reload resumes, it never restarts.** A screen fed by a stream, a log, a terminal or a paged feed does not call its first-load path (`reset()`, `lines = []`, a fresh connection from the start) to refresh. A stream that is connected is already current: the refresh only stamps `lastUpdated`. A dropped stream reconnects after the last event it saw. Lines on screen, the open job and steps, the follow-the-tail choice and the scroll stay.
- **R13. One load path, first load outside it.** A screen has one `load(reason?)` that fetches and writes into the state already drawn. What only the first load may do (show the spinner, set `loaded = false`, clear rows, pick a default selection or tab, scroll to the top, focus a field) lives in `onMount` or behind "nothing loaded yet", never in `load`. A refresh never calls `goto`, `invalidateAll` or `invalidate`: they rerun the route's `load` and replace `data`, and every `$state` seeded from `data` silently resets.
- **R14. Fetched records are new objects each time; hold ids, not objects.** `{#each}` over fetched records is keyed by the record's id (never the record itself, never left unkeyed when rows can be reordered, added or removed). Selection, the open record, expanded rows and the hovered row are stored as ids and looked up in the fresh data; a `$state` holding the old object shows stale values and loses its place on the next load. Reassign only what changed: a list whose ids and values are unchanged is not replaced.
- **R15. Nothing moves unless its data did.** A refresh never changes an element's size or position on its own: counters, sizes and durations use tabular figures (`font-variant-numeric: tabular-nums`) and a width that fits their usual range; a part that appears only after the first load reserves its place or appears with that load and stays; no badge, column, hint or button is shown or hidden by `loading`. A dialog, menu, dropdown or popover open over the screen stays open and keeps its contents through a refresh.
- **R16. Every screen with a `RefreshControl` passes the passive check** before it ships, at the 5 second interval, scrolled, with a field typed into: `bun run scripts/passive-check.ts` in the kit, run against the app (section 23). A failure is a bug in the screen, not in the check: fix the screen, or name a live region with `--allow` (a log tail, a terminal) and say why in the commit.

## 9. Loading, empty and error states

- **E1. First load of a screen**: the header is in place at once, with a centred `Spinner` below. Do not write "Loading..." text.
- **E2. A table that is loading** passes `loading`; it draws ghost rows. A table with no rows uses its own empty state (`emptyTitle`, `emptyText`, and `emptyAction` or `emptyExtra`).
- **E3. Empty has two meanings and the table tells them apart.** "Nothing exists yet" shows the creating action; "nothing matches" offers to clear search and filters. `ResourceTable` does this; pass `noun` so the copy names the rows.
- **E4. An empty state says what is missing and how it comes**, in two short lines: "No API keys yet." / "Create a key to let another system call this one." Never "No data".
- **E5. Errors, by where they happen:**

| What failed | What the user sees |
|---|---|
| The record of a detail screen is missing or failed to load | in place of the body, a `Flash kind="error"` saying what failed, with back and retry |
| A reload, with older data still on screen | an error flash; the data stays (R3) |
| A chart's own load | `ChartPanel`'s `error` with `onretry` |
| Another panel's own load, while the rest of the screen works | a `Flash kind="error"` inside that panel with a retry, and an error flash |
| A form's save | an error flash; the form keeps its values; field errors land on the field (FM8, FM9) |
| A verb from a menu or a button | `Notify.error(what, { detail: why })` |
| One field | the field's `.err` line |

- **E6. An error says what failed and why**, in the UI language: "Could not stop web-01" with the server's reason as `detail`. Never a raw status code alone, never the server's English on a Vietnamese screen, never "Something went wrong".
- **E7. No value is the muted no-value mark** (the U+2013 glyph `fmtDuration(null)` returns), never a hyphen, `N/A`, `null`, `0%` or an empty cell. A real zero is `0`.

## 10. Feedback: the Flashbar

`ConsoleShell` mounts the `Flashbar` once. Raise a card through `Notify` (`Notify.success`, `.error`, `.warning`, `.info`, `.loading`), each returning a `NotificationHandle`; `withNotification` wraps an async job in a loading card that settles itself.

- **F1. A message about the whole page goes in the Flashbar.** Errors (a failed load, verb or save), successes, and warnings about the page's state ("Sending is paused"). Never an inline banner at the top of the screen, never `alert()`, never a line of text written into the screen. Why: one place for every message, the same levels on every screen, and it stays in view while the page scrolls.
- **F2. Every verb reports its result.** Success: a flash naming the record ("Stopped web-01"). Failure: an error flash with the reason. A verb that ends silently reads as a broken button.
- **F3. An error flash says what failed in its message and why in `detail`.** When the app keeps a fuller report, the card carries a Details action (`actions`) that opens it.
- **F4. Levels close as the Flashbar decides**: success and info close themselves; warning, error and loading stay until dismissed or settled (`KEEP_LEVELS`). Do not change the timings.
- **F5. One flash per action, one flash per condition.** A bulk verb raises one summary (A8). A condition that can repeat (a failing auto-refresh, a page-state warning) keeps its handle and `set()`s the same card; it is closed when the condition clears and when the screen is left (in the screen's cleanup).
- **F6. Flash actions are for the obvious next step** ("Open the log", "Start now"), at most two beside Details.
- **F7. Inline only when the message belongs to one part of the screen** and is read while working in that part. These are the cases, and there are no others:

| Case | Where |
|---|---|
| One field is wrong | the field's `.err` line |
| What still blocks a form | the `Wizard`'s `reason`, or a step's `blocked` |
| A table has no rows, or none match | the table's own empty state |
| A chart has nothing in its range, or failed | `ChartPanel`'s `emptyTitle`, `emptyText`, `error` |
| The screen's record could not load at all | a `Flash kind="error"` in place of the body |
| The consequences of a verb about to run | `ConfirmModal`'s `lead` and `notes` |
| A standing fact about one panel, form section, step or dialog | a `Flash` inside it |

- **F7a. Where an inline `Flash` fits.** It is a note placed inside the `Panel`, `Wizard` step or `Modal` it is about: "This key is shown only once", "Rows 12 and 40 cannot be imported". It is never a direct child of the screen flow and never the result of something the user just did. The test: if the message would still make sense with that panel removed, it is about the page, and it is a flash.
- **F8. A long task is a Flashbar card with real progress.** Never a lone spinner, never a button that only goes disabled, never a progress bar drawn into the page. Long means anything that can run past about two seconds or whose length depends on the data: import, export, sync, reindex, upload, a bulk verb, a send to many people.
- **F9. Show the real value.** Raise `Notify.loading(message, { progress: 0 })` and move it with `handle.set({ progress })` (0 to 100), or pass `segments` when the job has named tasks (one bar segment each, its own `progress` from 0 to 1 and a `tone`). The plain spinner card is only for a server that reports no progress, and then the message says what it is doing.
- **F10. It settles into the same card.** On success the card turns green with the result ("Imported 1,204 rows") and becomes closeable; on failure it turns red, closeable, with the reason. Clear `progress` and `segments` when it settles. The button that started the task may show `loading` too, but that is never the only feedback.
- **F11. The task survives the page.** A running card stays while the user moves to another screen, and settles there. Do not block the screen behind a modal for the length of the job.

```ts
const result = await withNotification(
	t('app.reports.rebuilding'),
	async (handle) => {
		return await api.rebuild((done, total) => handle.set({ progress: (done / total) * 100 }));
	},
	(outcome) => t('app.reports.rebuilt', { count: outcome.rows })
);
```

- **F12. Progress that is data is not a task.** A quota bar, a job row's processed count, a file's own bar inside a file list are figures on the screen (`ProgressBar`) and stay where they are.

## 11. Forms

- **FM1. Create and edit are full screens** (`/items/new`, `/items/12/edit`) built on `Wizard`. A short ask tied to the current screen may be a modal (D2).
- **FM2. One primary verb, in the sticky bar**, named for what it does (`submitLabel`): "Create item", "Save changes". Never "Submit" or "OK".
- **FM3. No Cancel on a single-page form.** Leaving is the breadcrumb or the browser's Back, so leave out `cancelHref`. A stepped `Wizard` and a modal do have Cancel.
- **FM4. The bar explains itself.** While something blocks the form, `disabled` holds the button and `reason` says what ("Enter an email address"). An edit form stays disabled with "No changes yet" until something differs. Otherwise `summary` recaps what will be saved.
- **FM5. Validate as the user types, show it when they have tried.** A field shows its error once it holds something or once the form was submitted; an untouched empty field is not red. The error says what to enter ("Enter a password of at least 10 characters"), not that the field is invalid.
- **FM6. On a blocked submit, focus the first invalid field** and scroll it into view.
- **FM7. Required fields are marked `required`**; optional fields are not labelled "(optional)". A field's `.hint` says what it is for or its format, in one line.
- **FM8. Saving**: the bar's button shows `loading`, the fields stay as they are. On success raise a flash naming the record and go to its detail screen (or the list). On failure raise an error flash and keep every value.
- **FM9. Server-side field errors land on their fields.** What belongs to no field goes in the error flash.
- **FM10. Labels are nouns in sentence case** ("Email address"), no trailing colon. A toggle's label states the on condition ("Active").
- **FM11. Pick the control by the choice**: `Toggle` for on or off, `SegmentedControl` for two to four exclusive options, `Select` for more (`searchable` for a long list), `MultiSelect` for several, `Checkbox` for independent ticks, `OrderableList` for an order.

## 12. Dialogs, side panels and full screens

- **D1. Default to a full screen** for anything with its own address worth sharing: a record's detail, a create or edit form, a report.
- **D2. A `Modal` is for a short ask that belongs to the current screen** and ends in one decision: up to about four fields, no tabs, no table of its own. Renaming, setting one value, a test send. `wide` for a preview. If it needs sections, it is a screen.
- **D3. A side panel is for reading a row without leaving the list.** `DetailPanel` docks under or beside the content and shows the chosen row's facts. Selecting another row swaps its content; it does not stack panels.
- **D4. A modal's footer**: Cancel on the left of the primary verb, the primary last. Escape and the backdrop cancel. While its work runs the modal is not `dismissable`.
- **D5. Never open a modal from a modal.** The one exception is a `ConfirmModal` over a modal.
- **D6. A dialog's title is the verb and the object** ("Reset password"), matching the menu item that opened it.
- **D7. Several steps with a result at the end** are a stepped `Wizard` screen (`steps`, bound `step`), with its inputs in the query so a reload lands on the result. A short check before a commit is a `WizardModal`.

## 13. Navigation and breadcrumbs

- **N1. Breadcrumbs are the shell's band**, built from the route with `buildCrumbs`. A screen lends a label only for a segment it knows better (a record's name) with `setCrumbLabel`, and clears it on destroy. Never draw breadcrumbs or a back arrow in the page.

```ts
$effect(() => {
	const path = `/items/${item.id}`;

	setCrumbLabel(path, item.name);

	return () => clearCrumbLabel(path);
});
```

- **N2. Every screen has an address** and survives a reload: the record's id in the path, the tab, the wizard's inputs and a search's query in the query string.
- **N3. Anything that navigates is a real link** (`href`), so a middle click opens a new tab: record names, `Btn href`, `InfoGrid` cells with `href`, tabs with `href`, `ScreenLink`.
- **N4. Underlines carry meaning.** A solid underline navigates. A dashed underline in body colour (`.info-trigger`) reveals more about the value on click: `DateTime`, a `StatusBadge` with `detail`, `InfoPopover`. Do not style one as the other.
- **N5. A link out of the console** opens in a new tab and carries the external mark: `Btn external`, `ScreenLink external`, an `InfoGrid` cell with `leaves`.
- **N6. A screen that exists but is not built** is a side menu item with `soon: true`, never a blank page or a hidden entry.
- **N7. A record with no detail screen** links to its list with `?q=`, which `ResourceTable`'s `initialSearch` picks up.
- **N8. The browser tab's title is set in one place**: the app's layout, from the crumbs and `appTitle`; a `Wizard` sets its own (`windowTitle`). A screen does not write `document.title`.

## 14. Figures and charts

- **V1. Headline figures are one `OverviewBar`** of `OverviewCell`s under the header: three to six figures the screen exists to show. A row of figures with deltas and trends is one `StatGrid` of `StatTile`s. Never a row of small hand-made cards.
- **V2. A figure has a label, a value and a unit**, and nothing else. A ratio gets `progress`; a breakdown gets `segments`.
- **V3. Pick the display by the data**: a metric over time is a `TimeSeriesChart`; counts per bucket by part are `StackedBars`; parts of a whole are a `DistributionBar`; top N is a `RankedList`; activity by day is a `CalendarGraph`; a trend in a table cell is a `MiniSpark` and a short run of counts a `MiniBars`.
- **V4. A chart sits in a `ChartPanel` with a title** that names the metric and the period ("Requests, last 30 days"). Exact values are in the crosshair readout, and in the `table` view when one is given. Charts on one screen share a `ChartGroup` so their crosshairs move together.
- **V5. Colour means the same thing in every chart.** A series that is a state wears `--chart-good`, `--chart-warning`, `--chart-serious`, `--chart-critical` or `--chart-muted`; any other series takes a categorical slot (`--chart-1` to `--chart-8`) and keeps it when others are filtered out.
- **V6. No data is said in words** (`emptyTitle`, `emptyText`: "No requests in this period"), never an empty axis. Missing samples show as gaps, not zeros.
- **V7. A period control** is a `Dropdown` labelled with the current period, in the action bar (H5), and the choice applies to every chart on the screen.

## 15. Status, colour, badges and icons

- **ST1. State is a `StatusBadge`**: an icon and a word, coloured by the state. Use a word the kit knows (ST2); map a domain state onto one and pass its own word as `label`, or teach the kit a new one with `registerStatusTones` plus a `kit.status.<state>` string through `addStrings`. Never a coloured dot, coloured text or a filled pill.
- **ST2. The state words and their colours** (`STATE_STYLES`; the ones marked with a spinner turn):

| Colour | Means | States |
|---|---|---|
| green `--success` | working, done | running, ok, passed, success, allow |
| blue `--info`, `--link` | idle on purpose, in progress, a plain fact | paused, info, provisioning (spinner), in-progress (spinner) |
| amber `--warning` | needs attention, about to change | warning, open, queued, stopping, auto-restarting, deleting, loading (the last four spinning) |
| red `--error` | failed, blocked | failed, error, failure, incompatible, deny |
| grey `--text-secondary` | off, not started, unknown | stopped, cancelled, skipped, superseded, redirect, external, unknown, starting, restarting, pending (the last three spinning) |

- **ST3. Colour is never the only signal.** Every state has its icon and its word.
- **ST4. A state that explains itself on click** passes `detail` (the reason for a failure, a per-check breakdown with `StatusDetailRow`s).
- **ST5. Categories and kinds are plain text.** Badges are for state only.
- **ST6. Red is for destructive verbs and failures.** Not for emphasis, not for a required mark, not for a count.
- **ST7. Icons come from the icon font through `Icon` and the `icon` props**, by name. No emoji, no unicode glyphs as icons, no inline SVG icons, no other icon package.
- **ST8. One icon per meaning, on every screen:**

| Meaning | Icon |
|---|---|
| Create | `plus` (or the object's own: `userPlus`, `key`) |
| Edit | `pen` |
| View, open | `eye` |
| Delete | `trash` |
| Disable, stop, revoke | `ban` |
| Refresh, retry, sync | `rotate`, `reload` |
| Import, export, download | `fileImport`, `fileExport`, `download` |
| Copy | `copy` |
| Send | `paperPlane` |
| Settings | `sliders` |
| Opens elsewhere | `externalLink` |

- **ST9. An icon-only button has a `label`** (its accessible name) and a `title` (the kit tooltip). Prefer a button with text; icon-only is for tools inside a component (close, copy, remove a row).
- **ST10. Weight encodes state, not decoration**: a `regular` glyph for idle, `solid` for active.

## 16. Density

- **DN1. Controls are `--control-h` (1.75rem)** everywhere. Do not size a button, an input or a pager by hand.
- **DN2. Text sizes are the components'.** Do not set `font-size` in a screen to fit more in.
- **DN3. A crowded table hides columns** (`hidden` puts one in the gear), or passes `snug`; it does not shrink text. Compact rows are the reader's switch in the column gear.

## 17. Dates, numbers and units

- **DT1. Every moment shown to a user goes through `DateTime`**: `<DateTime at={row.createdAt} />`. A click opens every other reading (local with weekday, time zone, relative, UTC, ISO, Unix). Why: one click answers "when exactly, in which zone" on any screen.
- **DT2. One absolute format**: `DateTime`'s default ("14 Nov 2026, 14:02:11", from `fmtMoment`), 24-hour, in the UI language and the viewer's time zone. Pass `text` only for a shorter reading of the same moment (the time alone in a log).
- **DT3. Relative for recency, absolute for records.** "Last seen", "last run" and the refresh stamp are relative (`fmtRelative`). Created, issued, expires, audit and log times are absolute. Either way the other reading is one click away.
- **DT4. Date columns sort by the stored value** (`sortValue`), not by the printed text.
- **DT5. Numbers are grouped in the UI language** (`1,040` in English, `1.040` in Vietnamese). Never `toLocaleString()` without the UI locale, never `toFixed` for display.
- **DT6. A percentage** is the number followed by `%` with no space.
- **DT7. Durations use the two largest units** (`fmtDuration`: `3h 20m`, `2m 5s`, `45s`); sizes use binary steps with one decimal below 100 and a space before the unit (`fmtBytes`: `1.5 MB`, `240 MB`).
- **DT8. Numbers in a column align right** in tabular figures (layout.md).

## 18. Keyboard and accessibility

- **K1. Everything works from the keyboard.** The components do this; a hand-rolled control is where it breaks (G1). Never put `onclick` on a `div` or a `span`.
- **K2. The shared keys:**

| Key | Does |
|---|---|
| Tab, Shift+Tab | Move through controls in reading order |
| Enter, Space | Activate a button or a link, sort a column |
| Arrows, Home, End | Move in a menu, a select or a segmented control; Right opens a submenu |
| Escape | Close the menu, popover, modal or image viewer on top |

- **K3. Do not bind new global shortcuts in a screen.** A menu item's `shortcut` is a display hint for a key the screen already handles.
- **K4. Focus follows the work.** A modal takes focus and gives it back on close; a blocked submit focuses the first invalid field (FM6); after a delete, focus does not land on a removed element.
- **K5. Never remove the focus ring.** It is `var(--focus-ring)` (the `focus-ring` mixin) on every control.
- **K6. Every input has a visible label.** A group of controls has a name (`SegmentedControl`'s `label`, `ButtonGroup`'s `label`). Placeholders are examples, not labels.
- **K7. Images and icon-only controls have a name** (`label`, `aria-label`, `alt`). Decorative icons need none.
- **K8. Text meets contrast**: body text on `--text`, secondary on `--text-secondary`, nothing dimmer for text a user must read.
- **K9. Tooltips repeat nothing essential.** A truncated value carries its full text in the kit tooltip; anything the user needs to act on is visible without hover.
- **K10. Nothing moves unless it means something**: a spinner while work runs, a panel sliding in. No decorative animation in a screen.

## 19. Wording

One standard for every string, in both languages: a button, a flash, an empty state and a field hint.

- **W1. Both languages, same keys.** A new string is a new key in `en` and `vi` with the same placeholders.
- **W2. Build lists with `$derived`.** A `columns`, `filters` or menu array that calls `t()` must be `$derived([...])`, or its labels keep the language they were first built in.
- **W3. Data stores keys, not text.** A schema, an option list or a status map holds language keys and the renderer calls `t()`.
- **W4. Say what the thing is, plainly.** No "seamlessly", "powerful", "simply", "easily", "successfully", "please", "oops", "sorry". No lists padded to three to sound complete. No sentence that restates the heading above it. In Vietnamese: no "vui lòng", no "xin lỗi", no "một cách dễ dàng"; "thành công" only as the name of a state.
- **W5. No em or en dashes in prose.** Use a full stop, a comma, a colon or parentheses. The U+2013 glyph is only the no-value mark (E7). No exclamation marks.
- **W6. Sentence case everywhere**: titles, buttons, labels, menu items, column headers ("Create item", not "Create Item").
- **W7. Buttons and menu items are verbs** naming the action and, when it helps, the object: "Create item", "Revoke key", "Download". Never "OK", "Yes", "Submit", "Click here".
- **W8. One word per thing.** Use these and no synonyms:

| English | Vietnamese | Use |
|---|---|---|
| Actions | Thao tác | the selection's dropdown |
| Create | Tạo | making a new record ("New" only as the breadcrumb) |
| Edit | Sửa | changing a record |
| Save changes | Lưu thay đổi | an edit form's verb |
| Delete | Xóa | removing for good |
| Remove | Gỡ | taking out of a list without destroying it |
| Cancel | Hủy | backing out of a dialog |
| View details | Xem chi tiết | opening a record |
| Refresh | Làm mới | loading again |
| Retry | Thử lại | after a failure |
| Search | Tìm kiếm | |
| Status | Trạng thái | the state column |
| Pick a single item | Chỉ chọn một mục | hint on a one-target verb |

- **W9. Messages name the record**: "Stopped web-01", "Could not delete 2 of 5 items". Past tense for results, present for states.
- **W10. Errors say what happened and what to do**, without blame and without apology: "This name is already used. Enter another." Not "Invalid input".
- **W11. Write for the operator, not the developer.** No status codes, table names, class names or raw enum values in a sentence. An id appears as a value (mono, copyable), not as prose.
- **W12. Vietnamese is written, not translated.** Natural word order, full diacritics. Keep names of things that are names (API, webhook, JSON).
- **W13. Placeholders carry values, never grammar.** `{count} items` with its plural handled by the key, not a sentence glued from fragments.
- **W14. Protocol text is not a message.** Config keys, event names, file names and ids stay literal and are not translated.

## 20. Console rules

- **X1. No browser dialogs.** Never `window.confirm`, `alert` or `prompt`. A confirmation is a `ConfirmModal`, a message is a flash, an ask is a `Modal`.
- **X2. No native `title` tooltips.** A hint on a control goes through the `tooltip` action (`use:tooltip={{ content: t('app.items.hint') }}`) or a component's `title` prop, which uses it. A longer explanation sits behind a dashed `.info-trigger` that opens an `InfoPopover` on click.
- **X3. No one-side border on a rounded item.** A selected or active rounded item (a menu entry, a card, a list row) is marked with a tint (`--bg-hover`, `--bg-selected`), weight, or a full ring; never a `border-left` stripe or an inset shadow standing in for one. The same holds for callouts and notices: a full hairline or no border.
- **X4. Descriptions help the operator or do not exist.** UI copy never describes the implementation (which store, which endpoint, how the screen is built).
- **X5. Never change a table's `tableId` to push new default columns.** Preferences are stored under `<storagePrefix>.table.<id>`; a new id wipes every reader's saved layout. A new column arrives as `hidden` (the reader turns it on) or by its declared place, which `applyOrder` respects.
- **X6. Every human-facing string is a language key** in both `en` and `vi`, registered with `addStrings`. The kit's own strings live under `kit.*`; an app's under its own root.
- **X7. The collapsed side menu still shows every item's icon**, each named by `aria-label` and the kit tooltip. A `NavItem` without a meaningful `icon` is not allowed.
- **X8. Call `configureKit` before anything renders**, with the app's `storagePrefix`, so table layouts, the menu's state and the language land under the app's own keys.

## 21. Known gaps in the kit

None of these is a reason to hand-roll in an app.

| Rule | Missing |
|---|---|
| A2 | `DataTable` and `ResourceTable` default to `selectable="none"`; every screen must opt in |
| A4 | Ctrl or Cmd + click to add a row to the selection; the Menu key or Shift+F10 to open a row's menu |
| A8 | A bulk runner that reports one summary flash |
| A9 | `rowLabel` falls back to the row's id; pass a name every time |
| FM4, FM6 | No change tracking on `Wizard`; no helper to focus the first invalid field; no guard for leaving with unsaved changes |
| DT5 | No number formatter in the UI language |
| E5 | No empty-state or load-failed component for a plain panel |

## 22. Checklist for a new screen

- [ ] Every scrolling area is a `ScrollableContainer`; no `overflow: auto` or `scroll` (G1a)
- [ ] Starts with `PageHeader`; title matches the side menu; description is one or two sentences (P1 to P3)
- [ ] Action bar in order: refresh, Actions, screen-wide, create last; one `primary` button (H1, H3)
- [ ] No buttons in table cells; verbs declared once over a selection (T1, A1)
- [ ] Rows selectable with `selectable="multi"`, and an Actions dropdown opens the same menu (A2, A3)
- [ ] The toolbar's left side holds search, filters, or at least the count (T10)
- [ ] `rowLabel` is a name, never an id (A9)
- [ ] Disabled verbs say why (H4, A7)
- [ ] Destructive verbs go through `ConfirmModal` and name the record (C1, C3)
- [ ] Page messages are flashes; an inline `Flash` sits inside the part it is about (F1, F7)
- [ ] Every verb ends in a flash; bulk verbs in one (F2, A8)
- [ ] Long tasks run as a Flashbar card with progress that settles to success or error (F8 to F10)
- [ ] `RefreshControl` with `lastUpdated` and `storageKey`; a reload keeps data, selection and place (R1, R5, R6)
- [ ] Refresh keeps typed fields, resumes streams, holds ids, moves nothing; the passive check passes (R11 to R16)
- [ ] Loading, empty, no-match and failed states are the components' own (E1 to E5)
- [ ] Moments through `DateTime`; numbers in the UI language; no value is the no-value mark (DT1, DT5, E7)
- [ ] State is a `StatusBadge` with a known state word (ST1)
- [ ] The screen has an address that survives a reload; crumbs lent with `setCrumbLabel` and cleared (N1, N2)
- [ ] No `<button>`, `<table>`, hex colour or `px` in the screen (G1, G4)
- [ ] No `window.confirm`, `alert` or native `title`; no one-side stripe on a rounded item (X1 to X3)
- [ ] `tableId` set once and never changed (T3, X5)
- [ ] Every string is a key in both languages, plainly worded (W1, W4, X6)
- [ ] Checked at 1440, 1920 and 390, and from the keyboard (G6, K1)

## 23. The passive check

`scripts/passive-check.ts` drives a running app in headless Chromium with every remembered refresh interval read as 5 seconds. For each path it lets the screen settle, scrolls the main scrolling area part way, then watches two ticks and fails the screen on any of:

| Check | Rule | Fails when |
|---|---|---|
| removed | R5 | an element under the root is removed (a placeholder swapped in, a row, chart or panel remounted) |
| shift | R15 | the layout shift score over the ticks passes `--max-shift` (default 0.01) |
| scroll | R6 | a scrolling area that was scrolled is no longer where it was left |
| expanded | R6 | an element with `aria-expanded="true"` or an open `<details>` closes |

It then types into the first editable field of the screen (not a search box), watches two more ticks and fails it on:

| Check | Rule | Fails when |
|---|---|---|
| typed | R11 | the field no longer holds what was typed |
| focus | R6 | focus left the field |

```
bun run scripts/passive-check.ts --base http://127.0.0.1:8400 --prefix app \
	--credentials .dev/account.credentials /console/items /console/items/one
```

`--allow <selector>` exempts a live region from the removed and shift checks; `--no-type` skips the second phase on a screen whose only field is a filter. A screen with no request during the window is reported, since it may not refresh at all.
