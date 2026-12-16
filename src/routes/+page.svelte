<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { TestRunner } from '$showcase/framework/framework.svelte';
	import type { Report } from '$showcase/framework/types';
	import Runner from '$showcase/Runner.svelte';
	import { SCENES } from '$showcase/scenes';

	/**
	 * The showcase. Query: `?scene=<id>`, `?autoplay=1` (play a scene when it
	 * opens), `?delay=<ms>` between steps, `?ci=1` (nothing animates), and
	 * `?logSteps=1` (the report also goes to localStorage `kit-tests:report`).
	 * `window.__kitTests` is what the headless runner drives.
	 */
	const runner = new TestRunner(SCENES);

	let logSteps = false;

	function persist(report: Report): Report {
		if (logSteps) {
			try {
				localStorage.setItem('kit-tests:report', JSON.stringify(report));
			} catch {
				// storage blocked: the report is still on window.__kitTests
			}
		}

		return report;
	}

	function openScene(url: URL): void {
		const id = url.searchParams.get('scene') ?? SCENES[0]?.id ?? '';
		const groupId = url.searchParams.get('group');
		const groupIndex = Math.max(0, SCENES.find((scene) => scene.id === id)?.groups.findIndex((group) => group.id === groupId) ?? 0);

		if (id === runner.sceneId && groupIndex === runner.groupIndex && runner.groupState !== null) {
			return;
		}

		void runner.show(id, groupIndex).then(() => {
			if (runner.autoplay && !runner.running) {
				void runner.play(id, groupIndex).then(persist);
			}
		});
	}

	onMount(() => {
		const query = new URLSearchParams(location.search);
		const delay = Number(query.get('delay'));

		runner.autoplay = query.get('autoplay') === '1';
		logSteps = query.get('logSteps') === '1';

		if (query.has('delay') && Number.isFinite(delay)) {
			runner.delay = delay;
		}

		if (query.get('ci') === '1') {
			document.documentElement.classList.add('kit-ci');
		}

		const unwatch = runner.watchErrors();

		window.__kitTests = {
			scenes: SCENES.map((scene) => ({ id: scene.id, name: scene.name })),
			run: async (sceneId?: string) => persist(await runner.run(sceneId)),
			get report() {
				return runner.report;
			}
		};

		return () => {
			unwatch();
			delete window.__kitTests;
		};
	});

	afterNavigate(({ to }) => {
		if (to?.url) {
			openScene(to.url);
		}
	});
</script>

<Runner {runner} onreport={persist} />
