<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

# Layout

The frame and the spacing every console on the kit shares. Behaviour is in [GUIDELINES.md](../GUIDELINES.md); this file wins on layout. Lengths are rem on the scale in [style.md](style.md); a one-pixel rule is `var(--hairline)`. Breakpoints come from `shared.scss`: `$bp-narrow` 40rem, `$bp-medium` 64rem, `$bp-wide` 68.75rem, used as `@include below($bp-medium) { ... }`.

Desktop first: check every screen at 1440 and 1920 wide. A phone (390 wide) still reads top to bottom without sideways scroll.

## The page shell

`ConsoleShell` draws the frame; the app fills its snippets.

- **Top bar**, 3rem, `--bg-nav`: `brand` on the left, `search` in the middle, `region` pinned to the right edge (account menu, language, vitals).
- **Crumbs band**, 2.625rem, under the top bar: `Crumbs`, fed the trail from `buildCrumbs`. Breadcrumbs are never repeated in the page.
- **Side menu** (`SideNav`): `--nav-w` is 17.5rem expanded and 3rem collapsed. Collapsed, it shows every item's icon alone, named by `aria-label` and the kit tooltip. The state is remembered under `<storagePrefix>.nav.collapsed` unless `persistNav` is off.
- **Content**: the scroller. It pads 1.25rem top, `--content-gutter` (1.5rem) at the sides and 2.5rem at the bottom, plus `--split-bottom` and `--split-right` while a `DetailPanel` is docked. The `Flashbar` is its first child. A `workbench` screen (an editor, a terminal) runs to the side and bottom edges.
- **Status bar**, 1.75rem (`--statusbar-h`), `--bg-nav`: `status` on the left, `statusEnd` on the right.
- **Drawer** (`drawer`): under the content inside the page column; its height is `drawerHeight`, published as `--shell-h`.
- **Aside** (`aside`): docked beside everything under the top bar, crumbs included, so the page column narrows instead of being covered; its width is `asideWidth`, published as `--agent-w`.
- **Overlays** (`overlays`): floating layers the frame owns. Anything that floats picks a step of the `--z-*` scale (`--z-sticky`, `--z-split-panel`, `--z-shell`, `--z-popover`, `--z-menu`, `--z-modal`, `--z-tooltip`), never its own number.

## The screen flow

- A screen is a column of blocks: `PageHeader`, `OverviewBar`, `Tabs`, then panels, grids or the form. `PageHeader` and `OverviewBar` each leave 1rem below them; panels and grids on a screen sit 1rem apart too. Never add spacer divs.
- **Page header**: title, count, Info link and `extra` on the left; the action bar on the right in the order of GUIDELINES.md H1. The description runs under the title. When room runs out the action bar wraps under the title rather than squeezing it.

| Page type | Width | Shape |
|---|---|---|
| List | full | one `Panel flush` holding one `ResourceTable` |
| Dashboard | full | `OverviewBar` or `StatGrid`, then grids of panels and `ChartPanel`s |
| Detail | full | title with `StatusBadge`, `OverviewBar`, a summary `Panel` with `InfoGrid`, `Tabs` (`?tab=`), the tab's panels |
| Form | 52rem column | `Wizard`: panels stacked in one column, then the sticky bar (recap left, the one primary verb right) |
| Stepped form | 64rem | `Wizard` with `steps`: the numbered rail beside the form, one step at a time, Cancel / Previous / Next in the bar |

## Panels

- A section is a `Panel`: `--bg-panel`, a 0.1rem `--border-divider` edge, `--radius-container` corners. Header padding 0.75rem 1.25rem, body 1rem 1.25rem; `flush` drops the body padding (tables, stat grids).
- Panels never nest. Inside a panel, group with headings, an `InfoGrid` or plain rows.
- Panels side by side are a grid the screen declares: two, three or four columns `1rem` apart, dropping to one below `$bp-medium`. Panels in a row share its height.
- **No accent edges.** No coloured `border-left` (or right, or an inset shadow standing in for one) on a group, a callout, a card or a selected item. A box is a full hairline (`var(--hairline) solid var(--border-divider)`) or no border; what it is comes from an icon, a `StatusBadge`, or a faint tint.
- Facts are an `InfoGrid`: label above value, `columns` as `[at 64rem and up, at 40rem and up, below]`; give `[2, 2, 1]` inside a half-width panel.

## Forms

- `Wizard` holds the form: a 52rem column aligned to the content's left edge at every window width, sections stacked, never paired side by side.
- Fields go in a `FormGrid`: labels above inputs, hints under labels, errors under inputs; rows 1rem apart, columns 2rem apart. `cols={2}` pairs short related fields; a long field takes the whole row; a section that lays itself out (a list of toggles) uses `cols={1}`.
- A field is `.field` with `.lbl`, `.hint` and `.err`; an input is `.input`. Every control is `--control-h` (1.75rem) tall.

## Tables

- A list is a `Panel flush` with a `ResourceTable`. A secondary table (a breakdown, a record's runs) is a `DataTable` or `ResourceTable` in its own `Panel flush`, never in a padded body beside other content. No hand-written `<table>`.
- **Column order**: the record's name first (a link to its detail), then its status, then what describes it, numbers and dates last. An id, when shown, comes before the name.
- **Names** are links, never bold text; give the name column a `minWidth` so it is cut last.
- **Status** is a `StatusBadge` in a column titled Status.
- **Numbers** are right-aligned (`align: 'right'`) in tabular figures (`font-variant-numeric: tabular-nums`); a right-aligned column declares a `width`. No value is the no-value mark, never `0%` or an empty cell.
- **Dates** are a `DateTime` and sort by the stored value.
- **Codes** (keys, ids, event names, cron) are `.mono`; a copyable one is a `CopyValue` or `ResourceIdValue`.
- **Small visuals in a cell** stay small: `MiniSpark`, `MiniBars`, `DistributionBar`, a compact `ProgressBar`. One per column. A two-line cell is a `CellStack`.
- **Widths**: every column declares `width`; text that must stay readable declares `minWidth`. The least important columns start `hidden` and wait in the column gear. A header is never cut.
- **Long text** ends in an ellipsis (the `ellipsis` mixin) with the whole value in the kit tooltip.

## Toolbars

Every table keeps the built-in toolbar on its top edge inside the panel: search (`ResourceTable`) and filter groups on the left, pager and column gear on the right, all `--control-h` tall. Do not wrap it in another bar. The left side is never empty (GUIDELINES.md T10).

## Messages

- A message about the whole page is a card in the `Flashbar` at the top of the content.
- A long task is a loading card with progress that settles in place.
- Inline only for what belongs to one place: a field's `.err`, a table's empty state, a `Flash` inside the panel or dialog it is about.

## Stats and charts

- One `OverviewBar` per screen, under the header: label above value, dividers between cells. `columns` puts the cells on a grid when they always take more than one row.
- A row of figures with deltas and trends is a `StatGrid` of `StatTile`s (`min` is a tile's least width in rem); the tiles share hairline dividers, not cards.
- Charts are `ChartPanel`s in a two-column grid with related charts or a breakdown beside them. A chart takes a full row only when it is the screen's main series. Colours come from `--chart-*`; what each one means is in GUIDELINES.md V5.

## Empty, loading and error states

- Loading a screen: the header holds its place, a centred `Spinner` below.
- A table with no rows: the table's own empty state; with rows on their way, its ghost rows.
- A chart with nothing in range or failed: `ChartPanel`'s own placeholder, at the chart's height so nothing jumps.
- A record that is missing or failed: a `Flash kind="error"` in place of the body, with back and retry.
- A load error over stale data: a Flashbar error; the stale data stays.
