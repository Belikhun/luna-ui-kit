<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

# luna-ui-kit: project instructions

`@belikhun/luna-ui-kit` is a Svelte 5 library of components, styles, fonts and strings for dark operator consoles. Several consoles consume it from GitHub Packages; the showcase in `src/routes` and `src/showcase` is also its test bed. Bun is the runtime: no node, npm or npx anywhere.

## Rules

- **Neutral.** No consumer, product or tenant name in code, comments, docs or commits; no domain logic; no imports from an app (`$app` only in the showcase); `svelte` is the only peer dependency.
- **A prop or export change is breaking for every console**: bump the minor (0.x) and migrate them.
- **Every string is a key** under `kit.*` in both `src/lib/lang/en.json` and `vi.json` (`bun run langcheck`). New end-user strings go through the humanizer skill.
- **Every icon name is in** `src/lib/fonts/FontAwesome/FontAwesome.css` (checked by `icons.test.ts`).
- **Every component has a scene** that names it in `covers`, and a row in `docs/testing.md`.
- No native `title` tooltips (the `tooltip` action), no `window.confirm`/`alert` (`ConfirmModal`), every `<button>` has a `type`.
- Formatting: tabs, CRLF (LF where `.gitattributes` says), braces on every block, JSDoc on every export, the copyright header on every file, no em or en dashes. The full list is `docs/style.md`; UI rules are `GUIDELINES.md`.

## Commands

```
bun run check          # svelte-check over src/ and tests/
bun run langcheck      # language keys against the code
bun run test           # unit tests (happy-dom)
bun run build          # the showcase into build/
bun run test:e2e       # every scene headless against build/
bun run test:passive   # an app's refresh rules (GUIDELINES R5 to R16) against its running console
bun run package        # dist/ + publint
bun run eol            # line endings
```

## Release and commits

Release: `bun run scripts/version.ts X.Y.Z`, commit, tag `vX.Y.Z`; the publish workflow does the rest (`docs/development.md`).

Commits: one short line, emoji first, no body, no trailer.
