// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import type { Component } from 'svelte';

/**
 * The showcase's test model, ported from the old library's test framework:
 * a scene holds groups, a group mounts one stage and runs its steps in
 * order. A step that fails skips the rest of its group.
 */

/** What a step gets to drive its stage with. */
export interface StepContext<S> {
	/** The group's state; the stage renders from it, so writing it re-renders */
	state: S;
	/** The stage's root element */
	field: HTMLElement;
	/** A Svelte tick plus one animation frame */
	tick(): Promise<void>;
	wait(ms: number): Promise<void>;
	/** The first match in the stage, then in the document (menus and dialogs float); throws when missing */
	find(selector: string): HTMLElement;
	/** All matches in the stage, then in the document */
	findAll(selector: string): HTMLElement[];
	click(target: string | Element): Promise<void>;
	type(target: string | Element, text: string): Promise<void>;
	/** A key press on the focused element; trusted input through the driver when one is installed */
	press(key: string): Promise<void>;
	hover(target: string | Element): Promise<void>;
	/** A wheel turn over the element, in pixels; trusted through the driver when one is installed */
	wheel(target: string | Element, deltaY: number): Promise<void>;
	assertEqual(what: string, actual: unknown, expected: unknown): void;
	assertIs(what: string, value: unknown): void;
	assertNotNull(what: string, value: unknown): void;
}

/** One action and its check. */
export interface StepDef<S> {
	/** Named as the action: "disable all buttons" */
	name: string;
	/** Needs real input (focus moves, Tab order); skipped without a driver */
	trusted?: boolean;
	run(ctx: StepContext<S>): void | Promise<void>;
}

/** A stage and the steps run against it. */
export interface GroupDef<S> {
	id: string;
	name: string;
	stage: Component<{ state: S }>;
	/** A fresh state for each run */
	state(): S;
	steps: StepDef<S>[];
}

/** A page of the showcase. */
export interface SceneDef {
	id: string;
	/** A language key under `showcase.scene` */
	name: string;
	icon: string;
	/** Every kit component this scene shows; a unit test keeps the list complete */
	covers: string[];
	// each group is generic over its own state, so the list can only say `any`
	groups: GroupDef<any>[];
}

/** How one step ended. */
export type StepStatus = 'ready' | 'running' | 'passed' | 'failed' | 'skipped' | 'errored';

/** One line of the report. */
export interface StepReport {
	scene: string;
	group: string;
	step: string;
	status: StepStatus;
	message?: string;
	ms: number;
}

/** What a run returns, and what `window.__kitTests.report` holds. */
export interface Report {
	total: number;
	passed: number;
	skipped: number;
	failed: number;
	broken: number;
	errored: number;
	steps: StepReport[];
}

/** Declare a scene; typed so a group's steps see its own state. */
export function defineScene(scene: SceneDef): SceneDef {
	return scene;
}

/** Declare a group with its state type inferred from `state()`. */
export function defineGroup<S>(group: GroupDef<S>): GroupDef<S> {
	return group;
}

/** What the headless runner reads off the page. */
export interface KitTests {
	scenes: { id: string; name: string }[];
	run(sceneId?: string): Promise<Report>;
	readonly report: Report | null;
}

declare global {
	interface Window {
		__kitTests?: KitTests;
	}
}
