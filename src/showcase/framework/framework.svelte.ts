// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { tick } from 'svelte';
import { AssertFailed, assertEqual, assertIs, assertNotNull } from './assert';
import { driver, selectorFor, syntheticClick, syntheticHover, syntheticPress } from './driver';
import type { GroupDef, Report, SceneDef, StepContext, StepReport, StepStatus } from './types';

/**
 * The runner behind the showcase page and the headless run: which scene and
 * group is on stage, each step's outcome, the counters, and the report.
 */

/** A step's outcome as the log shows it. */
export interface StepResult {
	status: StepStatus;
	message?: string;
	ms: number;
}

const nextFrame = (): Promise<void> => new Promise((resolve) => {
	if (typeof requestAnimationFrame === 'function') {
		requestAnimationFrame(() => resolve());
	} else {
		setTimeout(resolve, 16);
	}
});

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

function stepKey(scene: string, group: string, index: number): string {
	return `${scene}/${group}/${index}`;
}

/** The showcase's runner. One per page. */
export class TestRunner {
	readonly scenes: SceneDef[];

	sceneId: string = $state('');
	groupIndex: number = $state(0);
	// the active group's state; the stage renders from it
	// each group has its own state shape, so the runner only holds `unknown`
	groupState: unknown = $state(null);
	// bumped to remount the stage with a fresh state
	mountKey: number = $state(0);
	stageError: string | null = $state(null);
	running: boolean = $state(false);
	autoplay: boolean = $state(false);
	delay: number = $state(500);
	results: Record<string, StepResult> = $state({});
	brokenGroups: Record<string, string> = $state({});
	report: Report | null = $state(null);
	field: HTMLElement | null = null;

	private pageErrors: string[] = [];

	constructor(scenes: SceneDef[]) {
		this.scenes = scenes;
		this.sceneId = scenes[0]?.id ?? '';
	}

	get scene(): SceneDef | undefined {
		return this.scenes.find((scene) => scene.id === this.sceneId);
	}

	get group(): GroupDef<unknown> | undefined {
		return this.scene?.groups[this.groupIndex];
	}

	/** Listen for page errors, so a step that throws somewhere else still counts. */
	watchErrors(): () => void {
		const onError = (event: ErrorEvent): void => {
			this.pageErrors.push(event.message);
		};

		const onRejection = (event: PromiseRejectionEvent): void => {
			this.pageErrors.push(String(event.reason));
		};

		const original = console.error;

		console.error = (...args: unknown[]) => {
			this.pageErrors.push(args.map(String).join(' '));
			original.apply(console, args);
		};

		window.addEventListener('error', onError);
		window.addEventListener('unhandledrejection', onRejection);

		return () => {
			console.error = original;
			window.removeEventListener('error', onError);
			window.removeEventListener('unhandledrejection', onRejection);
		};
	}

	/** Called by the stage boundary when a stage throws while mounting or rendering. */
	stageFailed(error: unknown): void {
		this.stageError = error instanceof Error
			? error.message
			: String(error);
	}

	/** Put a scene's group on stage with a fresh state. */
	async show(sceneId: string, groupIndex = 0): Promise<void> {
		const scene = this.scenes.find((item) => item.id === sceneId);
		const group = scene?.groups[groupIndex];

		if (!scene || !group) {
			return;
		}

		this.sceneId = sceneId;
		this.groupIndex = groupIndex;
		this.stageError = null;
		this.groupState = group.state();
		this.mountKey += 1;

		await tick();
		await nextFrame();
	}

	/** Every step result of a group, ready when it has not run. */
	stepResult(sceneId: string, groupId: string, index: number): StepResult {
		return this.results[stepKey(sceneId, groupId, index)] ?? { status: 'ready', ms: 0 };
	}

	/** The worst outcome among a group's steps, for its status dot. */
	groupStatus(sceneId: string, group: GroupDef<unknown>): StepStatus | 'broken' {
		if (this.brokenGroups[`${sceneId}/${group.id}`]) {
			return 'broken';
		}

		const statuses = group.steps.map((_, index) => this.stepResult(sceneId, group.id, index).status);

		for (const status of ['errored', 'failed', 'running', 'passed', 'skipped'] as const) {
			if (statuses.includes(status)) {
				return status;
			}
		}

		return 'ready';
	}

	/** The worst outcome in a scene. */
	sceneStatus(scene: SceneDef): StepStatus | 'broken' {
		const statuses = scene.groups.map((group) => this.groupStatus(scene.id, group));

		for (const status of ['broken', 'errored', 'failed', 'running', 'passed', 'skipped'] as const) {
			if (statuses.includes(status)) {
				return status;
			}
		}

		return 'ready';
	}

	private context(state: unknown): StepContext<unknown> {
		const field = this.field ?? document.body;

		const findAll = (selector: string): HTMLElement[] => {
			const local = [...field.querySelectorAll<HTMLElement>(selector)];

			return local.length > 0
				? local
				: [...document.querySelectorAll<HTMLElement>(selector)];
		};

		const find = (selector: string): HTMLElement => {
			const found = findAll(selector)[0];

			if (!found) {
				throw new AssertFailed(`nothing matches ${selector}`);
			}

			return found;
		};

		const resolve = (target: string | Element): Element => typeof target === 'string'
			? find(target)
			: target;

		const settle = async (): Promise<void> => {
			await tick();
			await nextFrame();
		};

		return {
			state,
			field,
			tick: settle,
			wait: sleep,
			find,
			findAll,

			async click(target) {
				const element = resolve(target);
				const real = driver();

				if (real) {
					await real.click(selectorFor(element));
				} else {
					syntheticClick(element);
				}

				await settle();
			},

			async type(target, text) {
				const element = resolve(target);

				if (!(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement)) {
					throw new AssertFailed('type: the target is not a text field');
				}

				element.focus();

				for (const char of text) {
					element.value += char;
					element.dispatchEvent(new InputEvent('input', { bubbles: true, data: char, inputType: 'insertText' }));
				}

				element.dispatchEvent(new Event('change', { bubbles: true }));
				await settle();
			},

			async press(key) {
				const real = driver();

				if (real) {
					await real.press(key);
				} else {
					syntheticPress(key);
				}

				await settle();
			},

			async hover(target) {
				const element = resolve(target);
				const real = driver();

				if (real) {
					await real.hover(selectorFor(element));
				} else {
					syntheticHover(element);
				}

				await settle();
			},

			assertEqual,
			assertIs,
			assertNotNull
		};
	}

	private record(sceneId: string, groupId: string, index: number, result: StepResult): void {
		this.results[stepKey(sceneId, groupId, index)] = result;
	}

	/** Run one group: mount its stage fresh, then its steps in order. */
	async runGroup(sceneId: string, groupIndex: number, out: StepReport[]): Promise<void> {
		const scene = this.scenes.find((item) => item.id === sceneId);
		const group = scene?.groups[groupIndex];

		if (!scene || !group) {
			return;
		}

		delete this.brokenGroups[`${sceneId}/${group.id}`];

		for (let index = 0; index < group.steps.length; index += 1) {
			this.record(sceneId, group.id, index, { status: 'ready', ms: 0 });
		}

		this.pageErrors = [];
		await this.show(sceneId, groupIndex);

		if (this.stageError !== null || this.pageErrors.length > 0) {
			const message = this.stageError ?? this.pageErrors.join('\n');

			this.brokenGroups[`${sceneId}/${group.id}`] = message;

			group.steps.forEach((step, index) => {
				this.record(sceneId, group.id, index, { status: 'skipped', message, ms: 0 });
				out.push({ scene: sceneId, group: group.id, step: step.name, status: 'skipped', message, ms: 0 });
			});

			return;
		}

		let stop = false;

		for (let index = 0; index < group.steps.length; index += 1) {
			const step = group.steps[index]!;

			if (this.delay > 0) {
				await sleep(this.delay);
			}

			let result: StepResult;

			if (stop) {
				result = { status: 'skipped', message: 'an earlier step failed', ms: 0 };
			} else if (step.trusted && !driver()) {
				result = { status: 'skipped', message: 'needs real input', ms: 0 };
			} else {
				this.record(sceneId, group.id, index, { status: 'running', ms: 0 });
				this.pageErrors = [];

				const started = performance.now();

				try {
					await step.run(this.context(this.groupState));
					await tick();

					result = this.pageErrors.length > 0
						? { status: 'errored', message: this.pageErrors.join('\n'), ms: 0 }
						: { status: 'passed', ms: 0 };
				} catch (error) {
					const message = error instanceof Error
						? error.message
						: String(error);

					result = error instanceof AssertFailed
						? { status: 'failed', message, ms: 0 }
						: { status: 'errored', message, ms: 0 };
				}

				result.ms = Math.round(performance.now() - started);

				if (result.status !== 'passed') {
					stop = true;
				}
			}

			this.record(sceneId, group.id, index, result);
			out.push({ scene: sceneId, group: group.id, step: step.name, ...result });
		}
	}

	/** Run a scene, or every scene, and return the report. */
	async run(sceneId?: string): Promise<Report> {
		const steps: StepReport[] = [];

		if (this.running) {
			throw new Error('a run is already going');
		}

		this.running = true;

		try {
			const scenes = sceneId
				? this.scenes.filter((scene) => scene.id === sceneId)
				: this.scenes;

			for (const scene of scenes) {
				for (let index = 0; index < scene.groups.length; index += 1) {
					await this.runGroup(scene.id, index, steps);
				}
			}
		} finally {
			this.running = false;
		}

		const count = (status: StepStatus): number => steps.filter((step) => step.status === status).length;
		const report: Report = {
			total: steps.length,
			passed: count('passed'),
			skipped: count('skipped'),
			failed: count('failed'),
			broken: Object.keys(this.brokenGroups).filter((key) => !sceneId || key.startsWith(`${sceneId}/`)).length,
			errored: count('errored'),
			steps
		};

		this.report = report;

		return report;
	}
}
