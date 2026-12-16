<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

# Development

Bun is the runtime for everything here: installs, scripts, tests and the published package's consumers. No `node`, `npm` or `npx`.

## Working on the kit

```
bun install
bun run dev                     # the showcase on http://localhost:8420 (KIT_DEV_HOSTS adds host names)
bun run check                   # svelte-check over src/ and tests/
bun run langcheck [--prune]     # language keys against the code
bun run test                    # unit tests
bun run build && bun run test:e2e   # the showcase, then every scene headless
bun run package                 # dist/, checked by publint
bun run eol                     # CRLF everywhere, LF where .gitattributes says
```

`bunfig.toml` sets `[run] bun = true`, so tools with a node shebang (vite, svelte-package, svelte-check, publint) run under Bun.

## Installing the package

The package is on GitHub Packages, which needs a token with `read:packages` even for a public package. Keep the token in the environment, never in a file:

```
gh auth refresh -s read:packages      # once
export GITHUB_PACKAGES_TOKEN=$(gh auth token)
```

A consuming app commits a `bunfig.toml` that names the variable:

```toml
[install.scopes]
"@belikhun" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_PACKAGES_TOKEN" }
```

In GitHub Actions, give the job `packages: read` and set `GITHUB_PACKAGES_TOKEN: ${{ secrets.GITHUB_TOKEN }}` on the install step; the package's settings must grant that repository read access. In a Docker build, pass it as a build secret (`RUN --mount=type=secret,id=gh_token,env=GITHUB_PACKAGES_TOKEN bun install --frozen-lockfile`).

## Trying a change in an app before a release

The kit's Vite plugin reads `LUNA_UI_KIT_DEV`. Nothing in the app's `package.json`, `bun.lock` or `node_modules` changes:

```
cd ~/luna-ui-kit && bunx --bun svelte-package --watch
cd <app>/web && LUNA_UI_KIT_DEV=$HOME/luna-ui-kit bunx --bun vite dev
```

With the variable set, `@belikhun/luna-ui-kit` and every subpath resolve to `<dir>/dist`, the directory is allowed to Vite's file server, `svelte` is deduplicated and the package is kept out of dependency prebundling. `svelte-check` and `vite build` without the variable read the installed release, as CI and production do. Do not use `bun link`: `bun install` undoes it.

## Releasing

1. `bun run scripts/version.ts X.Y.Z` (a prop or export change that breaks a consumer bumps the minor while the kit is 0.x).
2. Commit, then tag `vX.Y.Z` and push the tag.
3. `.github/workflows/publish.yml` checks the tag against `package.json`, runs the checks and publishes to GitHub Packages.
4. `.github/workflows/pages.yml` publishes the showcase from `main` to https://belikhun.github.io/luna-ui-kit/ (Pages source: GitHub Actions).
5. Update each consuming app with `bun add @belikhun/luna-ui-kit@X.Y.Z` and run its checks.

## CI minutes

The workflows keep their runs short: Bun is pinned (`bun-version`, bumped in all three workflows together), Bun's package cache and Playwright's Chromium are cached per `bun.lock` (`actions/cache`), a cache hit installs only Chromium's system libraries, a newer push cancels the CI run it supersedes, and changes to Markdown or `docs/` start neither CI nor a Pages build. A new workflow follows the same pattern: pinned Bun, the cache step after `setup-bun`, a `concurrency` group, and `paths-ignore` for documentation.
