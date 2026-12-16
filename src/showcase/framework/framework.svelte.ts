// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { tick } from 'svelte';
import { AssertFailed, assertEqual, assertIs, assertNotNull } from './assert';
import { driver, selectorFor, syntheticClick, syntheticHover, syntheticPress, syntheticWheel } from './driver';
import { logGroupBroken, logGroupEnd, logGroupStart, logRunEnd, logRunStart, logStep } from './log';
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
	/** The checks that held while the step ran; a failed step stops at the one that did not */
	checks?: number;
}

// a hidden tab gets no animation frames, so the timer stands in for one;
// without it a run in a background tab would wait forever on its first step
const nextFrame = (): Promise<void> => new Promise((resolve) => {
	const timer = setTimeout(resolve, 50);

	if (typeof requestAnimationFrame === 'function') {
		requestAnimationFrame(() => {
			clearTimeout(timer);
			resolve();
		});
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
	// after a scene's run, go on to the next scene
	autoNextScene: boolean = $state(false);
	delay: number = $state(500);
	results: Record<string, StepResult> = $state({});
	brokenGroups: Record<string, string> = $state({});
	// how many times each row has flashed: a group as it starts, a step as it ends
	pulses: Record<string, number> = $state({});
	report: Report | null = $state(null);
	field: HTMLElement | null = null;

	private pageErrors: string[] = [];

	/** The checks that held in the step running now */
	private checks = 0;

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

	/**
	 * How many times a row has flashed: a group (`scene/group`) each time it
	 * starts, a step (`scene/group/index`) each time it ends. The page keys the
	 * flash on it, so the same row flashes again on every run.
	 */
	pulse(key: string): number {
		return this.pulses[key] ?? 0;
	}

	private flash(key: string): void {
		this.pulses[key] = (this.pulses[key] ?? 0) + 1;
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

			async wheel(target, deltaY) {
				const element = resolve(target);
				const real = driver();

				if (real) {
					await real.wheel(selectorFor(element), deltaY);
				} else {
					syntheticWheel(element, deltaY);
				}

				await settle();
			},

			assertEqual: (what, actual, expected) => {
				assertEqual(what, actual, expected);
				this.checks += 1;
			},

			assertIs: (what, value) => {
				assertIs(what, value);
				this.checks += 1;
			},

			assertNotNull: (what, value) => {
				assertNotNull(what, value);
				this.checks += 1;
			}
		};
	}

	private record(sceneId: string, groupId: string, index: number, result: StepResult): void {
		this.results[stepKey(sceneId, groupId, index)] = result;

		if (result.status !== 'ready' && result.status !== 'running') {
			this.flash(stepKey(sceneId, groupId, index));
		}
	}

	/** Run one group: mount its stage fresh, then its steps in order. */
	async runGroup(sceneId: string, groupIndex: number, out: StepReport[]): Promise<void> {
		const scene = this.scenes.find((item) => item.id === sceneId);
		const group = scene?.groups[groupIndex];

		if (!scene || !group) {
			return;
		}

		logGroupStart(sceneId, group.id, group.name);

		try {
			await this.runGroupSteps(sceneId, groupIndex, group, out);
		} finally {
			logGroupEnd();
		}
	}

	/** The body of {@link runGroup}: mount the stage, then each step in order. */
	private async runGroupSteps(sceneId: string, groupIndex: number, group: GroupDef<unknown>, out: StepReport[]): Promise<void> {
		delete this.brokenGroups[`${sceneId}/${group.id}`];
		this.flash(`${sceneId}/${group.id}`);

		for (let index = 0; index < group.steps.length; index += 1) {
			this.record(sceneId, group.id, index, { status: 'ready', ms: 0 });
		}

		this.pageErrors = [];
		await this.show(sceneId, groupIndex);

		if (this.stageError !== null || this.pageErrors.length > 0) {
			const message = this.stageError ?? this.pageErrors.join('\n');

			this.brokenGroups[`${sceneId}/${group.id}`] = message;
			logGroupBroken(message);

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

			const result: StepResult = stop
				? { status: 'skipped', message: 'an earlier step failed', ms: 0 }
				: await this.execute(sceneId, group, index);

			if (result.status !== 'passed' && result.status !== 'skipped') {
				stop = true;
			}

			this.record(sceneId, group.id, index, result);
			out.push({ scene: sceneId, group: group.id, step: step.name, ...result });
			logStep(`${groupIndex + 1}.${index + 1}`, step.name, result);
		}
	}

	/** Run one step against the stage as it stands, marking it running meanwhile. */
	private async execute(sceneId: string, group: GroupDef<unknown>, index: number): Promise<StepResult> {
		const step = group.steps[index]!;

		if (step.trusted && !driver()) {
			return { status: 'skipped', message: 'needs real input', ms: 0 };
		}

		this.record(sceneId, group.id, index, { status: 'running', ms: 0 });
		this.pageErrors = [];
		this.checks = 0;

		const started = performance.now();
		let result: StepResult;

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
		result.checks = this.checks;

		return result;
	}

	/**
	 * Run one step again, as the legacy page did on a click: against the stage
	 * that is up, without remounting it, so a step can be retried in place. A
	 * step of a group that is not on stage puts that group up first.
	 */
	async runStep(sceneId: string, groupIndex: number, index: number): Promise<void> {
		const group = this.scenes.find((item) => item.id === sceneId)?.groups[groupIndex];

		if (this.running || !group?.steps[index]) {
			return;
		}

		this.running = true;

		try {
			if (sceneId !== this.sceneId || groupIndex !== this.groupIndex) {
				await this.show(sceneId, groupIndex);
			}

			const result = await this.execute(sceneId, group, index);

			this.record(sceneId, group.id, index, result);
			logStep(`${sceneId} ${groupIndex + 1}.${index + 1}`, group.steps[index]!.name, result, true);
		} finally {
			this.running = false;
		}
	}

	/**
	 * What a click on a group does, as on the legacy page: run that group, and
	 * with autoplay on, the rest of the scene after it; with "next scene" on too,
	 * every scene after this one.
	 */
	async play(sceneId: string, groupIndex = 0): Promise<Report> {
		const at = this.scenes.findIndex((scene) => scene.id === sceneId);
		const plan: [string, number][] = [];

		for (let sceneIndex = at; sceneIndex < this.scenes.length; sceneIndex += 1) {
			const scene = this.scenes[sceneIndex]!;
			const first = sceneIndex === at ? groupIndex : 0;
			const last = this.autoplay ? scene.groups.length : first + 1;

			for (let index = first; index < last; index += 1) {
				plan.push([scene.id, index]);
			}

			if (!this.autoplay || !this.autoNextScene) {
				break;
			}
		}

		return this.runPlan(plan);
	}

	/** Run a scene, or every scene, and return the report. */
	async run(sceneId?: string): Promise<Report> {
		const scenes = sceneId
			? this.scenes.filter((scene) => scene.id === sceneId)
			: this.scenes;

		return this.runPlan(scenes.flatMap((scene) => scene.groups.map((_, index): [string, number] => [scene.id, index])), sceneId);
	}

	/** Run the listed groups in order and report on them. */
	private async runPlan(plan: [string, number][], sceneId?: string): Promise<Report> {
		const steps: StepReport[] = [];

		if (this.running) {
			throw new Error('a run is already going');
		}

		this.running = true;

		const started = performance.now();
		const [first] = plan;

		if (first) {
			logRunStart(plan.length, `${first[0]} / ${this.scenes.find((scene) => scene.id === first[0])?.groups[first[1]]?.id ?? first[1]}`);
		}

		try {
			for (const [scene, index] of plan) {
				await this.runGroup(scene, index, steps);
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
		logRunEnd(report, performance.now() - started);

		return report;
	}
}
