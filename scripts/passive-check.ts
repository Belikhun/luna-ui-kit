// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

/**
 * Checks GUIDELINES R5 (a timed refresh is passive) against a running app.
 * Every `<prefix>.refresh.*` interval reads as 5 seconds, each screen is left
 * to settle, then a MutationObserver over its content counts the elements a
 * refresh adds and removes across two ticks. A passive refresh updates text
 * and attributes in place; any element removed (a placeholder swapped in, a
 * row or chart remounted) fails the screen.
 *
 *   bun run scripts/passive-check.ts --base http://127.0.0.1:8400 --prefix app \
 *     --credentials .dev/account.credentials /console/instances /console/domains
 *
 * `--credentials` names a file of `username=` and `password=` lines (never pass
 * a password as an argument); the sign-in form is the one at `/login`.
 * `--root` is the observed element (default `main`), `--allow` a selector whose
 * subtree may churn (a live log), `--ticks` how many ticks to watch (default 2).
 */

import { chromium } from 'playwright';

const args = process.argv.slice(2);
const paths: string[] = [];
const options: Record<string, string> = {};

for (let index = 0; index < args.length; index += 1) {
	const arg = args[index]!;

	if (arg.startsWith('--')) {
		options[arg.slice(2)] = args[index + 1] ?? '';
		index += 1;
	} else {
		paths.push(arg);
	}
}

const base = (options.base ?? 'http://127.0.0.1:8400').replace(/\/+$/, '');
const prefix = options.prefix ?? 'kit';
const root = options.root ?? 'main';
const allow = options.allow ?? '';
const ticks = Number(options.ticks ?? 2);
const TICK_MS = 5000;

if (paths.length === 0) {
	console.error('name at least one path to check');
	process.exit(2);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

await page.addInitScript((refreshPrefix: string) => {
	const read = Storage.prototype.getItem;

	Storage.prototype.getItem = function (key: string): string | null {
		return key.startsWith(`${refreshPrefix}.refresh.`)
			? '5000'
			: read.call(this, key);
	};
}, prefix);

if (options.credentials) {
	const lines = (await Bun.file(options.credentials).text()).split(/\r?\n/);
	const field = (name: string): string => {
		const line = lines.find((entry) => entry.startsWith(`${name}=`)) ?? '';

		return line.slice(name.length + 1);
	};

	await page.goto(`${base}/login`);
	await page.fill('input[autocomplete="username"], input[name="username"]', field('username'));
	await page.fill('input[type="password"]', field('password'));
	await page.keyboard.press('Enter');
	await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20_000 });
}

let failed = 0;

for (const path of paths) {
	let requests = 0;
	const count = (request: { url(): string }): void => {
		if (new URL(request.url()).pathname.startsWith('/api/')) {
			requests += 1;
		}
	};

	await page.goto(`${base}${path}`);
	await page.waitForTimeout(TICK_MS - 500);
	await page.evaluate(([rootSelector, allowSelector]) => {
		const target = document.querySelector(rootSelector) ?? document.body;
		const state = { added: 0, removed: 0, seen: {} as Record<string, number> };
		const allowed = (node: Node): boolean => {
			const element = node.nodeType === 1 ? node as Element : node.parentElement;

			return !!allowSelector && !!element?.closest(allowSelector);
		};
		const name = (element: Element): string => {
			const classes = [...element.classList].filter((entry) => !entry.startsWith('svelte-')).slice(0, 2);

			return [element.tagName.toLowerCase(), ...classes].join('.');
		};
		const observer = new MutationObserver((records) => {
			for (const record of records) {
				if (allowed(record.target)) {
					continue;
				}

				for (const node of record.addedNodes) {
					if (node.nodeType === 1) {
						state.added += 1;
						state.seen[name(node as Element)] = (state.seen[name(node as Element)] ?? 0) + 1;
					}
				}

				for (const node of record.removedNodes) {
					if (node.nodeType === 1) {
						state.removed += 1;
					}
				}
			}
		});

		observer.observe(target, { childList: true, subtree: true });
		(window as unknown as { __passive: unknown }).__passive = { state, observer };
	}, [root, allow] as const);

	page.on('request', count);
	await page.waitForTimeout(TICK_MS * ticks + 1000);
	page.off('request', count);

	const result = await page.evaluate(() => {
		const probe = (window as unknown as { __passive: { state: { added: number; removed: number; seen: Record<string, number> }; observer: MutationObserver } }).__passive;
		probe.observer.disconnect();

		return probe.state;
	});
	const churned = Object.entries(result.seen).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([key, value]) => `${key} x${value}`).join(', ');
	const ok = result.removed === 0;

	if (!ok) {
		failed += 1;
	}

	console.log(`${ok ? 'PASS' : 'FAIL'} ${path}  requests=${requests} added=${result.added} removed=${result.removed}${churned ? `  ${churned}` : ''}`);

	if (requests === 0) {
		console.log(`     no request during the window: ${path} may not refresh on a timer`);
	}
}

await browser.close();
process.exit(failed > 0 ? 1 : 0);
