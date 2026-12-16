<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

# Coding style

How the kit's own code is written. Screens built on the kit follow [GUIDELINES.md](../GUIDELINES.md); the frame and spacing are in [layout.md](layout.md).

## Runtime

- **Bun is the only runtime.** Scripts run with `bun run`, packages install with `bun install`, one-off tools run with `bunx --bun`. No `node`, `npm` or `npx` in scripts, docs or workflows.
- The commands: `bun run check` (svelte-check), `bun run test` (unit tests), `bun run test:e2e`, `bun run langcheck [--prune]`, `bun run eol`, `bun run package` (the published `dist/`), `bun run dev` (the showcase).

## Formatting

- **Indentation: tabs, never spaces.** YAML, whose spec forbids tabs, uses two spaces.
- **Line endings: CRLF**, UTF-8. The exceptions, pinned in `.gitattributes`, stay LF because a shell reads them: `.github/**/*.yml` and `*.yaml`, `Dockerfile`, `.dockerignore`, `*.sh`. `bun run eol` normalises the tree; configure any formatter to CRLF and tabs.
- **Single quotes in TypeScript and Svelte scripts**, as the existing files are written.
- **CSS lengths are rem, on the scale.** Quarter steps from 1rem up (1, 1.25, 1.5, 1.75, 2, ...); below 1rem, eighth steps too (0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875), plus 0.1rem for a chrome border. A one-pixel rule is `var(--hairline)`, the only width that renders the same at every column boundary. Never invent an off-scale value; a few deliberate ones (0.8125rem mono text, 0.6875rem) carry a comment saying why. A value the browser hands over in device pixels (`getBoundingClientRect`, `offsetWidth`) stays px in TypeScript and is converted on its way into a style.

## Styles are SCSS

- **Every stylesheet and every `<style>` block is SCSS** (`<style lang="scss">`). No plain `.css` in `src/` except the vendored font faces.
- **One declaration per line, nested, breathing.** States and children nest with `&`; a blank line separates rules. Nesting preserves the cascade: two rules of equal specificity still resolve by source order.
- **Comments are `//`**, so they never reach the output. Keep the ones that explain a metric, a hack or a design decision; drop the ones that restate the property.
- **Tokens stay CSS custom properties** in `tokens.scss`, read at runtime, never flattened into Sass variables. A component reads `var(--...)`; it does not hard-code a colour.
- **The shared partial** `shared.scss` (breakpoints `$bp-narrow`, `$bp-medium`, `$bp-wide`; `$ease-out`; mixins `below`, `ellipsis`, `focus-ring`, `fill`, `glass`, `bare-button`) is injected into every SCSS block by `vite.config.ts`, so a component never adds an `@use` line. It stays output-free. Media queries go through `@include below($bp-medium) { ... }`.

## Code shape

- **Never a one-line `if`.** Every `if`, `else`, `for` and `while` body gets braces and its own lines. Guard clauses are welcome, and still take three lines.
- **Let the code breathe.** A blank line between logical blocks: after a group of guards, between gathering inputs, computing and returning, around loops and `try` blocks, and between members of a class or object literal that span several lines.
- **One statement per line.** No comma-chained declarations, no several concerns packed into one expression. Prefer a named intermediate to nested calls.
- **Multi-line ternaries.** A ternary that does not fit one short line puts `?` and `:` each at the start of its own indented line; nested ternaries indent one level per branch.

```ts
// Wrong
if (!row) return null;
const tone = row.paused ? 'paused' : row.running ? 'running' : 'stopped';

// Right
if (!row) {
	return null;
}

const tone = row.paused
	? 'paused'
	: row.running
		? 'running'
		: 'stopped';
```

## Naming

- Locals, parameters, module-internal values and functions: `camelCase`.
- Exported constants (primitive or frozen values): `ALL_CAPS_WITH_UNDERSCORES` (`STATE_STYLES`, `PAGE_SIZES`, `AUTOCLOSE_MS`).
- Exported objects, classes, interfaces, types and components: `PascalCase` (`Notify`, `Notifications`, `TablePrefs`, `DataTable`).
- A component file is `PascalCase.svelte`; its helpers and types live in a lowercase sibling module (`table.ts`, `menu.ts`, `grid.ts`, `statusbadge.ts`), which the barrel re-exports.

## Types and documentation

- **Full types everywhere.** `strict` and `noUncheckedIndexedAccess` stay satisfied, not cast away.
- **Every export has a JSDoc block**: functions, constants, types, and every prop in a component's `$props()` type that is not self-evident. A component's script opens with a JSDoc block saying what it is for.
- **Every export goes through the barrel** `src/lib/index.ts`; `tests/unit/exports.test.ts` checks that every component is there.
- Svelte 5 runes only: `$props`, `$state`, `$derived`, `$effect`, `$bindable`. Snippets, not slots.

## Copyright header

Every source file opens with the header, in the file's comment syntax:

```ts
// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)
```

The same two lines with `//` in SCSS; `#` in YAML; in Svelte and Markdown an HTML comment:

```svelte
<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->
```

## Strings

- **Every string a human reads is a key**, in both `src/lib/lang/en.json` and `src/lib/lang/vi.json`, under `kit.<component>.<name>`, read with `t('kit.table.columns')` and `{name}` placeholders. A new string is a new entry in both. `bun run langcheck` reports keys the code uses that English lacks and any difference between the locales; `--prune` drops keys nothing reads.
- A `columns`, `filters` or menu array holding `t()` calls is `$derived([...])`, or it keeps the language it was built in.
- Data stores keys, not text; the renderer calls `t()`. Protocol text stays literal: storage keys, event names, ids.
- The kit never prints: no `console.*` in `src/lib`.

## Prose

- **No em or en dashes in prose**: comments, docs, strings. Use a semicolon, a colon, a comma, parentheses or two sentences. The U+2013 glyph is reserved for the no-value mark.
- Say what a thing is, plainly: no "seamlessly", no "powerful", no padded lists, no sentence that restates the heading above it.
- **Neutral names.** No product, tenant or customer name anywhere in the repository; examples use generic ones (`items`, `web-01`). `tests/unit/neutral.test.ts` checks it.

## Comments

- **Comments say why, not what.** Never comment obvious logic.
- **Do comment** ambiguity, workarounds, hidden behaviour, non-obvious constraints, and a value that looks wrong but is deliberate.
