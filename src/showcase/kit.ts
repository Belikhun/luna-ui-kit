// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { addStrings, configureKit } from '$lib';
import en from './lang/en.json';
import vi from './lang/vi.json';

/**
 * The showcase's own setup, imported first by the root layout: the kit's
 * settings under the `kit` prefix, and the runner's strings.
 */
configureKit({ storagePrefix: 'kit', appTitle: 'luna-ui-kit' });
addStrings('en', en);
addStrings('vi', vi);
