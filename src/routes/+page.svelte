<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	// a placeholder until the showcase lands; importing the barrel puts the
	// whole library under `bun run check`
	import { Btn, configureKit, t } from '$lib';

	configureKit({ storagePrefix: 'kit', appTitle: 'luna-ui-kit' });
</script>

<Btn variant="primary">{t('kit.common.confirm')}</Btn>
