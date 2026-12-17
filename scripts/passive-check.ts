// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

/**
 * Checks GUIDELINES section 8 (R5, R6, R11, R15) against a running app. Every
 * `<prefix>.refresh.*` interval reads as 5 seconds and each screen is left to
 * settle. Phase one scrolls the main scrolling area part way and watches two
 * ticks: an element removed (a placeholder swapped in, a row or chart
 * remounted), a layout shift, a scroll that moved or an expanded part that
 * closed fails the screen. Phase two types into the first editable field and
 * watches two more ticks: the text must still be there, with focus on it.
 * GUIDELINES section 23 lists the checks.
 *
 *   bun run scripts/passive-check.ts --base http://127.0.0.1:8400 --prefix app \
 *     --credentials .dev/account.credentials /console/instances /console/domains
 *
 * `--credentials` names a file of `username=` and `password=` lines (never pass
 * a password as an argument); the sign-in form is the one at `/login`.
 * `--root` is the observed element (default `main`), `--allow` a selector whose
 * subtree may churn (a live log), `--ticks` how many ticks to watch per phase
 * (default 2), `--max-shift` the layout shift allowed (default 0.01), and
 * `--no-type` skips phase two.
 */

import { chromium } from 'playwright';

const args = process.argv.slice(2);
const paths: string[] = [];
const options: Record<string, string> = {};

// flags that take no value
const SWITCHES = new Set(['--no-type']);

for (let index = 0; index < args.length; index += 1) {
	const arg = args[index]!;

	if (SWITCHES.has(arg)) {
		options[arg.slice(2)] = 'true';
	} else if (arg.startsWith('--')) {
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
const maxShift = Number(options['max-shift'] ?? 0.01);
const typing = options['no-type'] !== 'true';
const TICK_MS = 5000;
const MARKER = 'passive-check';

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

/** What phase one saw on a screen. */
interface Watch {
	added: number;
	removed: number;
	seen: Record<string, number>;
	shift: number;
	scrollMoved: string[];
	collapsed: number;
}

/** What phase two saw on a screen, or why it did not run. */
interface Typed {
	field: string | null;
	kept: boolean;
	focused: boolean;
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
		const state = { added: 0, removed: 0, seen: {} as Record<string, number>, shift: 0 };
		const allowed = (node: Node | null): boolean => {
			const element = node && node.nodeType === 1 ? node as Element : node?.parentElement;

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

		// layout shifts outside an allowed region, as Chromium scores them
		const shifts = new PerformanceObserver((list) => {
			for (const entry of list.getEntries() as Array<PerformanceEntry & { value: number; hadRecentInput: boolean; sources?: Array<{ node: Node | null }> }>) {
				if (entry.hadRecentInput) {
					continue;
				}

				if (entry.sources?.length && entry.sources.every((source) => allowed(source.node))) {
					continue;
				}

				state.shift += entry.value;
			}
		});

		shifts.observe({ type: 'layout-shift', buffered: false });

		// scroll every scrolling area part way, outside allowed regions
		const scrolled: Array<{ element: Element; top: number; label: string }> = [];

		for (const element of [target, ...target.querySelectorAll('*')]) {
			if (allowed(element) || element.scrollHeight - element.clientHeight < 80) {
				continue;
			}

			const overflow = getComputedStyle(element).overflowY;

			if (overflow !== 'auto' && overflow !== 'scroll') {
				continue;
			}

			element.scrollTop = Math.floor((element.scrollHeight - element.clientHeight) * 0.4);
			scrolled.push({ element, top: element.scrollTop, label: name(element) });
		}

		const expanded = [...target.querySelectorAll('[aria-expanded="true"], details[open]')].filter((element) => !allowed(element));

		observer.observe(target, { childList: true, subtree: true });
		(window as unknown as { __passive: unknown }).__passive = { state, observer, shifts, scrolled, expanded };
	}, [root, allow] as const);

	page.on('request', count);
	await page.waitForTimeout(TICK_MS * ticks + 1000);

	const watch: Watch = await page.evaluate(() => {
		const probe = (window as unknown as {
			__passive: {
				state: { added: number; removed: number; seen: Record<string, number>; shift: number };
				observer: MutationObserver;
				shifts: PerformanceObserver;
				scrolled: Array<{ element: Element; top: number; label: string }>;
				expanded: Element[];
			};
		}).__passive;

		probe.observer.disconnect();
		probe.shifts.disconnect();

		return {
			...probe.state,
			scrollMoved: probe.scrolled
				.filter((entry) => !entry.element.isConnected || Math.abs(entry.element.scrollTop - entry.top) > 1)
				.map((entry) => entry.label),
			collapsed: probe.expanded.filter((element) => !element.isConnected
				|| (element.tagName === 'DETAILS' ? !(element as HTMLDetailsElement).open : element.getAttribute('aria-expanded') !== 'true')).length
		};
	});

	let typed: Typed = { field: null, kept: true, focused: true };

	if (typing) {
		const field = await page.evaluateHandle(([rootSelector, allowSelector]) => {
			const target = document.querySelector(rootSelector) ?? document.body;
			const candidates = target.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input:not([type]), input[type="text"], input[type="number"], input[type="url"], input[type="email"], textarea');

			for (const element of candidates) {
				const box = element.getBoundingClientRect();

				if (element.disabled || element.readOnly || box.width === 0 || box.height === 0) {
					continue;
				}

				if (element.closest('[role="search"], .search, .toolbar, [role="dialog"]') || (allowSelector && element.closest(allowSelector))) {
					continue;
				}

				if (element.getAttribute('autocomplete') === 'off' && element.placeholder && /search|filter|tìm|lọc/i.test(element.placeholder)) {
					continue;
				}

				return element;
			}

			return null;
		}, [root, allow] as const);
		const element = field.asElement() as import('playwright').ElementHandle<HTMLInputElement> | null;

		if (element) {
			const isNumber = await element.evaluate((input) => input.type === 'number');
			const text = isNumber ? '424242' : MARKER;
			const label = await element.evaluate((input) => input.name || input.id || input.getAttribute('aria-label') || input.tagName.toLowerCase());

			await element.click();
			await page.keyboard.press('End');
			await page.keyboard.type(text);
			await page.waitForTimeout(TICK_MS * ticks + 1000);

			const after = await element.evaluate((input, expected) => ({
				kept: input.isConnected && input.value.includes(expected),
				focused: input.isConnected && document.activeElement === input
			}), text);

			typed = { field: label, ...after };
		}
	}

	page.off('request', count);

	const problems: string[] = [];

	if (watch.removed > 0) {
		problems.push(`removed=${watch.removed}`);
	}

	if (watch.shift > maxShift) {
		problems.push(`shift=${watch.shift.toFixed(3)}`);
	}

	if (watch.scrollMoved.length > 0) {
		problems.push(`scroll moved: ${watch.scrollMoved.join(', ')}`);
	}

	if (watch.collapsed > 0) {
		problems.push(`collapsed=${watch.collapsed}`);
	}

	if (!typed.kept) {
		problems.push(`typed text lost in ${typed.field}`);
	}

	if (typed.kept && !typed.focused) {
		problems.push(`focus left ${typed.field}`);
	}

	if (problems.length > 0) {
		failed += 1;
	}

	const churned = Object.entries(watch.seen).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([key, value]) => `${key} x${value}`).join(', ');
	const field = typed.field ? ` typed=${typed.field}` : '';

	console.log(`${problems.length > 0 ? 'FAIL' : 'PASS'} ${path}  requests=${requests} added=${watch.added} shift=${watch.shift.toFixed(3)}${field}`);

	for (const problem of problems) {
		console.log(`     ${problem}`);
	}

	if (problems.length > 0 && churned) {
		console.log(`     churn: ${churned}`);
	}

	if (requests === 0) {
		console.log(`     no request during the window: ${path} may not refresh on a timer`);
	}
}

await browser.close();
process.exit(failed > 0 ? 1 : 0);
