// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { addStrings, configureKit } from '$lib';
import en from './lang/en.json';
import vi from './lang/vi.json';

/**
 * The showcase's own setup, called first by the root layout: the kit's
 * settings under the `kit` prefix, and the runner's strings. It is a call,
 * not a bare import, because the package marks only styles as having side
 * effects and the bundler drops an import that is used for nothing else.
 */
export function setupShowcase(): void {
	configureKit({ storagePrefix: 'kit', appTitle: 'luna-ui-kit' });
	addStrings('en', en);
	addStrings('vi', vi);
}
