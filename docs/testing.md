<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

# Testing

How the kit's components are tested, what each test layer is for, and what a new component brings with it.

## 1. Three layers

| Layer | Where | What it proves |
|---|---|---|
| Unit | `tests/unit/*.test.ts`, `bun test` under happy-dom | Pure logic (formatting, matching, menus, crumbs, deltas) and the DOM contract of a component: the roles, names and `aria-*` it renders, what a click or a key does to its props and callbacks |
| Scenes | `src/showcase/scenes/*`, run in a real browser | Behaviour on the same page people look at: each scene mounts its components on a stage and steps through them (click, type, keys, hover). `bun run test:e2e` runs every scene headless |
| Visual | `test-results/<scene>.png`, uploaded by CI | One full-page screenshot per scene after its steps. A person or a reviewing agent looks at them; 1.0.0 has no pixel diff |

`tests/setup.ts` is preloaded by `bunfig.toml`: it registers happy-dom and a Bun plugin that compiles `.svelte` files and `.svelte.ts` modules with the Svelte compiler (styles are dropped). `bun test` must run with `--conditions browser`, which `bun run test` passes; without it Svelte resolves its server build and `mount` throws. Helpers live in `tests/unit/helpers.ts`: `render(component, props)`, `click`, `press`, `settle`, `text` (a text snippet for `children`); everything mounted is removed after each test, and `localStorage` is cleared.

## 2. Running them

```
bun run test                    # unit tests
bun run build                   # the showcase into build/ (the scenes run against it)
bun run test:e2e                # every scene, headless Chromium
bun run test:e2e menus dialogs  # only these scenes
E2E_HEADED=1 bun run test:e2e   # watch it
E2E_DELAY=500 bun run test:e2e  # pause between steps, as the showcase does (0 by default)
bun run dev                     # the showcase at http://localhost:8420, run scenes by hand
```

`scripts/e2e.ts` serves `build/` with `Bun.serve`, drives Chromium through the `playwright` library, and installs `window.__kitDriver` so steps get real key presses, clicks, hovers and wheel turns. It fails on any failed, broken or errored step, any page error or `console.error`, and any request that finds nothing. The first run on a machine needs `bunx playwright install chromium`.

CI (`.github/workflows/ci.yml`) runs `check`, `langcheck`, `test`, `package`, `build`, then the scenes, and uploads `test-results/` every time.

In a browser the showcase takes `?scene=<id>`, `?group=<id>` (open the scene on that group), `?autoplay=1` (run the scene when it opens), `?delay=<ms>` between steps, `?ci=1` (nothing animates) and `?logSteps=1` (the report also goes to `localStorage['kit-tests:report']`). `window.__kitTests.run(sceneId?)` returns the report.

The page works like the old library's test page. Click a scene to open it, a group to run that group, or a step to run just that step again on the stage as it is. With **Autoplay** on, opening a scene runs it, and clicking a group runs the rest of the scene from there; **Autoplay next scene** carries on into the scenes after it. **Full test** runs every scene. **Timeout** is the pause between steps. The step list follows the step that is running. Unlike the old page, the field holds one group's stage at a time, so each group starts from fresh state.

Every run also prints to the browser console, as the old page did: a line when it starts, a folding group per test group with one line per step (mark, number, name, status, time, checks, and why it failed or was skipped), and the tally at the end. Failures print as warnings, never `console.error`, since the runner treats an error as the step erroring.

## 3. Coverage by component

Unit files are under `tests/unit/`. "Scene" is `scene / group`. "Keyboard and accessibility" is the contract the component keeps; the scene steps and unit tests check the parts their own columns name.

| Component | Scene | Steps assert | Unit test | Keyboard and accessibility | Visual states to show |
|---|---|---|---|---|---|
| Btn | buttons / states | variants, palette colours, disabled, async spinner, hold to confirm, link form | buttons | Enter and Space (hold), `aria-pressed`, `aria-busy`, name from `label` or `title`, every `<button>` typed | default, hover, focus, active, disabled, loading, large, icon only, long label |
| ButtonGroup | buttons / groups | joined buttons, one group | buttons | `role="group"` with a name | default, with a primary |
| SplitBtn | buttons / groups | main action, caret opens its menu | menu | caret has a name, `aria-pressed` while open | default, open, disabled |
| TriangleBackground | buttons / states | field drawn behind a primary | triangles | `aria-hidden` | colours, border style, hover |
| Checkbox, Toggle | inputs / checks | toggle, indeterminate, disabled | | Space toggles, label names it | on, off, mixed, disabled |
| Slider | inputs / checks | arrow keys step the value, the value shows formatted | | a native range input: arrows, Home, End, `aria-valuetext` | default, disabled, formatted value, ticks and end labels, label hidden |
| SearchInput | inputs / search | typing, clear, Enter | | Escape clears | empty, filled, focused |
| SegmentedControl | inputs / search | choosing a segment | | arrows move | default, disabled option |
| Select, MultiSelect | inputs / selects | open, pick, filter, nothing matches | select | `aria-haspopup="listbox"`, `aria-expanded`, `aria-selected`, Escape | closed, open, filtered, empty match, disabled, mono, long option |
| OrderableList | inputs / orderable | keyboard moves, announcement | orderable | arrows, Home, End on the grip; grip named; live region | default, dragging, disabled |
| LanguagePicker | inputs / selects, i18n / switch | switching language | i18n | menu keys | en, vi |
| Dropdown | menus / dropdown | open, run, disabled item with its reason | menu | arrows, Home, End, Escape, typeahead, focus returns to the trigger | closed, open, danger item, disabled item |
| ContextMenu | menus / context | right click, submenu, shortcuts | menu | `role="menuitem"`, ArrowRight and ArrowLeft for submenus, Tab closes | header, separators, submenu, shortcut |
| Modal | dialogs / modal | open, Escape, close button, not dismissable | modal | `aria-modal`, focus moves in, Tab is trapped, focus returns to the opener | open, wide, long body, footer |
| ConfirmModal | dialogs / confirm | confirm runs the verb, cancel only closes | modal | as Modal | danger, primary, with notes |
| Wizard, WizardModal | dialogs / wizard | next, back, blocked step with its reason, finish | | step list reachable, focus on the step | first, middle, blocked, last |
| InfoPopover | dialogs / popovers | opens on click, closes outside | | `aria-expanded` on the trigger, Escape | text, rows, wide |
| ImageViewer | dialogs / popovers | open, zoom, step, close | | dialog named by the image, Escape, tools named | one image, several, zoomed |
| Panel, PageHeader, Tabs | layout / page, panels | title and count, tab switch, fold | | tabs: arrows, `aria-selected` | default, folded, actions |
| FormGrid, InfoGrid, CellStack, OverviewBar, OverviewCell, ScreenLink | layout / panels | cells render, copy, links | | copy buttons named | empty value, long value, link |
| ScrollableContainer | layout / scroll | overflows and draws its own thumb, the controller eases to either end, a vertical wheel moves a sideways strip | scrollable (also scans every style for a native `overflow: auto` or `scroll`) | the content stays a real scroller, so keys, find in page and sticky children work | idle, hovered thumb, dragged thumb, horizontal |
| DetailPanel | layout / detail | dock, collapse, close, resize | | tools named and tooltipped | bottom, right, collapsed |
| DataTable | tables / data | sort, filter, selection, hidden columns, saved layout | datatable, table | sortable header is a focusable button with `aria-sort`, Enter and Space sort; row checkbox named; resize handle named | empty, loading, many rows, selection, striped, compact, wrapped |
| ResourceTable | tables / resource | search, filters, actions | datatable | as DataTable | no match, filtered |
| PagingBar, ResourceIdValue, CopyValue | tables / bits | paging, copy | | buttons named | first page, last page, copied |
| StatusBadge | status / badges | every tone has a word, a registered tone, detail popover | statusbadge | icon plus word, never colour alone | every tone, with detail |
| ProgressBar, Spinner, DateTime, RefreshControl, Icon, ShellGlyph | status / progress | value follows, refresh stamps the time, date card | datetime, icons | DateTime trigger `aria-expanded`; refresh buttons named | warning zone, segmented, compact |
| Flash, Flashbar, TooltipHost | messages / inline, flashbar, tooltip | kinds render, dismiss, stacked cards, action, job settles, hover hint | flashbar (also progress cards: one bar, one segment per task, settled), notifications, tooltip | dismiss named, tooltip `role="tooltip"` | each level, loading with segments, stacked |
| ProgressReporter, flattenProgress, activeStep, progressSegments | progress / tree, card | reports roll up and bubble, the roll-up only grows, a failure marks its step | progress (ids, weights, expected count, float rounding, monotonic, listener order, task, settle, snapshot) | | fresh, mid-flight, done, failed, warned |
| ProgressTree | progress / tree, frozen | rows tick, spin or idle by the job's state, a failed step shows why, indent and bars line up | progresstree | `role="list"` with a name, one `listitem` per step | running, done, failed, warning outranks done, empty |
| progressFlash, applyProgress | progress / card | a deploy raises a loading card, it follows each report, it settles green, or red with the reason | progress, flashbar | the settled card is closeable | loading with segments, success, error, success with an action stays open |
| TimeSeriesChart, StackedBars, SeriesTable | charts / panels | plot drawn, legend hides a series, table view | chart | legend entries `aria-pressed`, table view for screen readers | one series, many, threshold, empty |
| ChartPanel | charts / panels | error with retry | | | ready, loading, empty, error, denied |
| StatGrid, StatTile, MiniBars, MiniSpark | charts / figures | tiles, loading tile, sparks | stattile | loading tile `aria-busy` | delta good, bad, neutral; loading |
| AnimatedNumber | charts / figures | a changed figure rolls and settles | animatednumber | the value read once, not each step | whole counts stay whole; easing ends |
| RankedList, DistributionBar, CalendarGraph | charts / lists | expand, select a row, slices, day cells | ranked, calendargraph | ranked rows are buttons when selectable, cells `role="img"` with a label | empty, long mono path |
| ConsoleShell, SideNav, Crumbs | shell / sidenav, crumbs, frame | current page, collapse keeps every icon, tooltip names a folded item, remembered state, trail | nav, sidenav, crumbs | collapsed items are links with `aria-label` and the kit tooltip, no `title`; toggle `aria-expanded`; crumbs `aria-current` | expanded, collapsed, soon tag |

Every scene also shows its components in Vietnamese once the i18n scene has switched (`i18n / switch`), and the strings tests check both locales hold the same keys. The kit is dark only; the print tokens cover chart surfaces on a printed page.

## 4. Keyboard contract

- Buttons: Enter and Space press; a hold-to-confirm button fills while either is held. An icon-only button has a name.
- Menus (Dropdown, ContextMenu, SplitBtn, LanguagePicker): the first enabled item takes focus on open; ArrowDown and ArrowUp wrap; Home and End; a letter jumps to the next item starting with it; ArrowRight opens a submenu, ArrowLeft leaves it; Escape closes and focus returns to the trigger; Tab closes.
- Dialogs: focus moves to the first control in the body (the dialog itself when there is none); Tab and Shift+Tab stay inside; Escape closes a dismissable dialog; focus returns to the element that opened it.
- Tabs and segmented controls: arrows move the selection.
- Tables: a sortable header is focusable and sorts on Enter or Space; row checkboxes and the row menu are reachable by keyboard.
- Side menu: every item is a link with a name, also when the menu is collapsed (the label then lives in `aria-label` and the kit tooltip).
- Nothing uses a native `title` for a hint; `buttons.test.ts` scans the markup.

## 5. Adding a component

1. Export it from `src/lib/index.ts`; its module goes under `components/` (no `.svelte.ts` there; rune modules sit at the root of `src/lib`).
2. Put every string in both `src/lib/lang/en.json` and `vi.json`; `bun run langcheck`.
3. Any icon it names must be in `FontAwesome.css`; `icons.test.ts` checks literal names.
4. Show it in a scene: a stage component and steps in an existing scene, or a new `*.scene.ts` plus stage added to `src/showcase/scenes/index.ts`, with the component's name in `covers`. `scenes.test.ts` fails until a scene covers it.
5. Add a unit test for any logic and for its DOM contract (roles, names, keys).
6. Add its row to section 3.
7. `bun run check && bun run test && bun run build && bun run test:e2e` all pass.

## 6. Writing steps

- Name a step after the action: "disable every button", "pick Vietnamese from the picker".
- One subject per step. A failed step skips the rest of its group, so later steps may rely on earlier ones.
- Use `ctx.click`, `ctx.type`, `ctx.press`, `ctx.hover` and `ctx.wheel`: in the headless run they are real input, in a plain browser synthetic events. Mark a step `trusted: true` when only real input works (focus movement by Tab, a wheel turn that ScrollableContainer must read the way a mouse sends it); it is skipped without the driver.
- Read and change the group's state through `ctx.state`; it is fresh for every group.
- Wait with `ctx.tick()`; use `ctx.wait(ms)` only for a timer the component owns.
- Find elements with `ctx.find` and `ctx.findAll`: they look in the stage first, then the page (menus and dialogs portal out). Mark stage parts with `data-part`.
- A stage that throws marks its group broken; an error logged while a step runs marks it errored.

## Refresh in the consoles

The scenes cannot see how an app reloads its own data, so the refresh rules (GUIDELINES R5, R6, R11 to R16) are checked against each running console with `bun run test:passive` (GUIDELINES section 23). It fails a screen whose timed refresh removes elements, shifts the layout, moves a scroll, closes an expanded part, or drops text typed into a field or its focus.
