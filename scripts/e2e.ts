// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

/**
 * The headless scene runner: `bun run test:e2e [scene...]`.
 *
 * Serves the built showcase (`build/`, from `bun run build`) with Bun.serve,
 * opens it in headless Chromium through the `playwright` library, runs every
 * scene's steps through the page's own framework (`window.__kitTests`), and
 * gives steps real input through `window.__kitDriver`. Saves one screenshot
 * per scene under `test-results/`, prints the step log, and exits 1 on any
 * failed, broken or errored step, any page error or `console.error`, and any
 * request that found nothing.
 *
 * Environment: `BASE_PATH` as the build used it (empty by default),
 * `E2E_PORT` (4173), `E2E_HEADED=1` to watch, `E2E_DELAY` (ms between steps, 0).
 */

import { chromium, type Page } from 'playwright';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';

interface StepReport {
	scene: string;
	group: string;
	step: string;
	status: string;
	message?: string;
	ms: number;
}

interface Report {
	total: number;
	passed: number;
	skipped: number;
	failed: number;
	broken: number;
	errored: number;
	steps: StepReport[];
}

interface KitWindow {
	__kitTests?: {
		scenes: { id: string; name: string }[];
		run(sceneId?: string): Promise<Report>;
	};
	__kitDriverCall?: (kind: string, value: string) => Promise<void>;
}

const ROOT = resolve(import.meta.dir, '..');
const BUILD = join(ROOT, 'build');
const RESULTS = join(ROOT, 'test-results');
const BASE = (process.env.BASE_PATH ?? '').replace(/\/+$/, '');
const PORT = Number(process.env.E2E_PORT ?? 4173);
const ONLY = process.argv.slice(2);

// the showcase pauses between steps so a person can follow a run; a headless
// run has nobody watching, and the pause was most of the job's time
const DELAY = Number(process.env.E2E_DELAY ?? 0);

// Playwright's names for keys a step may send as their `KeyboardEvent.key`
const KEY_NAMES: Record<string, string> = { ' ': 'Space' };

if (!existsSync(join(BUILD, 'index.html'))) {
	console.error('build/index.html is missing: run `bun run build` first');
	process.exit(1);
}

const missing: string[] = [];

/** The file a request names under build/, or null. */
function fileFor(pathname: string): string | null {
	if (BASE && !pathname.startsWith(BASE)) {
		return null;
	}

	const relative = decodeURIComponent(pathname.slice(BASE.length)) || '/';
	const path = normalize(join(BUILD, relative));

	if (!path.startsWith(BUILD)) {
		return null;
	}

	for (const candidate of [path, join(path, 'index.html'), `${path}.html`]) {
		if (existsSync(candidate) && statSync(candidate).isFile()) {
			return candidate;
		}
	}

	return null;
}

const server = Bun.serve({
	port: PORT,
	hostname: '127.0.0.1',

	fetch(request) {
		const url = new URL(request.url);
		const file = fileFor(url.pathname);

		if (!file) {
			missing.push(url.pathname);

			return new Response('not found', { status: 404 });
		}

		return new Response(Bun.file(file), {
			headers: extname(file) === '.html'
				? { 'content-type': 'text/html; charset=utf-8' }
				: {}
		});
	}
});

const origin = `http://127.0.0.1:${server.port}${BASE}`;
const browser = await chromium.launch({ headless: process.env.E2E_HEADED !== '1' });
let failures = 0;

/** Give the page real input: the driver the framework looks for. */
async function installDriver(page: Page): Promise<void> {
	await page.exposeFunction('__kitDriverCall', async (kind: string, value: string) => {
		if (kind === 'press') {
			await page.keyboard.press(KEY_NAMES[value] ?? value);
		} else if (kind === 'click') {
			await page.click(value, { timeout: 5000 });
		} else if (kind === 'hover') {
			await page.hover(value, { timeout: 5000 });
		} else if (kind === 'wheel') {
			const { selector, deltaY } = JSON.parse(value) as { selector: string; deltaY: number };
			await page.hover(selector, { timeout: 5000 });
			await page.mouse.wheel(0, deltaY);
		}
	});

	await page.addInitScript(() => {
		const call = (kind: string, value: string): Promise<void> => (window as unknown as KitWindow).__kitDriverCall!(kind, value);

		(window as unknown as { __kitDriver: unknown }).__kitDriver = {
			press: (key: string) => call('press', key),
			click: (selector: string) => call('click', selector),
			hover: (selector: string) => call('hover', selector),
			wheel: (selector: string, deltaY: number) => call('wheel', JSON.stringify({ selector, deltaY }))
		};
	});
}

try {
	mkdirSync(RESULTS, { recursive: true });

	const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
	const probe = await context.newPage();
	await probe.goto(`${origin}/?ci=1`);
	await probe.waitForFunction(() => !!(window as unknown as KitWindow).__kitTests);

	const scenes = await probe.evaluate(() => (window as unknown as KitWindow).__kitTests!.scenes.map((scene) => scene.id));
	await probe.close();

	for (const id of scenes.filter((scene) => ONLY.length === 0 || ONLY.includes(scene))) {
		const page = await context.newPage();
		const errors: string[] = [];

		page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
		page.on('console', (message) => {
			if (message.type() === 'error') {
				errors.push(`console.error: ${message.text()}`);
			}
		});

		await installDriver(page);
		await page.goto(`${origin}/?scene=${encodeURIComponent(id)}&ci=1&delay=${DELAY}`);
		await page.waitForFunction(() => !!(window as unknown as KitWindow).__kitTests);

		const report = await page.evaluate((sceneId) => (window as unknown as KitWindow).__kitTests!.run(sceneId), id);
		await page.screenshot({ path: join(RESULTS, `${id}.png`), fullPage: true });
		await page.close();

		const bad = report.failed + report.broken + report.errored;

		console.log(`\n${bad === 0 && errors.length === 0 ? 'PASS' : 'FAIL'} ${id}: ${report.passed}/${report.total} passed, ${report.skipped} skipped`);

		for (const step of report.steps) {
			const line = `  ${step.status.padEnd(8)} ${step.group} / ${step.step}`;
			console.log(step.message ? `${line}: ${step.message}` : line);
		}

		for (const error of errors) {
			console.log(`  ${error}`);
		}

		failures += bad + errors.length;
	}

	await context.close();
} finally {
	await browser.close();
	server.stop(true);
}

if (missing.length > 0) {
	console.log(`\nnot found: ${[...new Set(missing)].join(', ')}`);
	failures += missing.length;
}

console.log(failures === 0 ? '\nall scenes passed' : `\n${failures} problem(s)`);
process.exit(failures === 0 ? 0 : 1);
