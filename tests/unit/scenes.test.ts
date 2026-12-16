// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { SCENES } from '../../src/showcase/scenes';
import en from '../../src/showcase/lang/en.json';

const LIB = resolve(import.meta.dir, '../../src/lib');

describe('showcase scenes', () => {
	test('every component and shell part is covered by a scene', () => {
		const covered = new Set(SCENES.flatMap((scene) => scene.covers));
		const missing: string[] = [];

		for (const dir of ['components', 'shell']) {
			for (const file of readdirSync(join(LIB, dir)).filter((name) => name.endsWith('.svelte'))) {
				const name = file.replace('.svelte', '');

				if (!covered.has(name)) {
					missing.push(name);
				}
			}
		}

		expect(missing).toEqual([]);
	});

	test('scene and group ids are unique, and every scene has a name and steps', () => {
		const ids = SCENES.map((scene) => scene.id);
		expect(new Set(ids).size).toBe(ids.length);

		for (const scene of SCENES) {
			expect((en.showcase.scene as Record<string, string>)[scene.id], scene.id).toBeTruthy();
			expect(scene.name).toBe(`showcase.scene.${scene.id}`);

			const groups = scene.groups.map((group) => group.id);
			expect(new Set(groups).size, scene.id).toBe(groups.length);

			for (const group of scene.groups) {
				expect(group.steps.length, `${scene.id}/${group.id}`).toBeGreaterThan(0);
			}
		}
	});
});
