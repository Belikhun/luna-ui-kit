<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

# Install and set up

## Install

The package is on GitHub Packages, so installing it takes a token with the `read:packages` scope. Keep that token in the environment and out of any file. Install with Bun.

```sh
gh auth refresh -s read:packages
export GITHUB_PACKAGES_TOKEN=$(gh auth token)
bun add @belikhun/luna-ui-kit
```

```toml
# bunfig.toml
[install.scopes]
"@belikhun" = { url = "https://npm.pkg.github.com/", token = "$GITHUB_PACKAGES_TOKEN" }
```

## Set up

```ts
// vite.config.ts: the plugin copies the fonts into static/, the scss options give every component style the kit's mixins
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

```html
<!-- src/app.html (add /AlbulaPro/ and /FontAwesome/ to .gitignore) -->
<link rel="stylesheet" href="/AlbulaPro/AlbulaPro.css" />
<link rel="stylesheet" href="/FontAwesome/FontAwesome.css" />
```

```scss
// src/app.scss
@use '@belikhun/luna-ui-kit/styles/tokens.scss';
@use '@belikhun/luna-ui-kit/styles/base.scss';
```

```ts
// run once, before anything renders; every storage key the kit writes starts with storagePrefix
import { configureKit } from '@belikhun/luna-ui-kit';

configureKit({ storagePrefix: 'console', appTitle: 'Console' });
```
