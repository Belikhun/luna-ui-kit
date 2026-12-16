// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import { describe, expect, test } from 'bun:test';
import Crumbs from '../../src/lib/shell/Crumbs.svelte';
import { buildCrumbs } from '../../src/lib/shell/crumbs';
import { render } from './helpers';

const ROOT = { label: 'Console', href: '/' };

describe('buildCrumbs', () => {
	test('literal segments are capitalised, dynamic ones kept as typed', () => {
		const crumbs = buildCrumbs({
			pathname: '/apps/web-01/settings',
			routeId: '/apps/[app]/settings',
			root: ROOT,
			pageRoutes: new Set(['/apps', '/apps/[app]', '/apps/[app]/settings'])
		});
		expect(crumbs).toEqual([
			ROOT,
			{ label: 'Apps', href: '/apps' },
			{ label: 'web-01', href: '/apps/web-01' },
			{ label: 'Settings', href: '/apps/web-01/settings' }
		]);
	});

	test('a prefix without a page of its own has no link', () => {
		const crumbs = buildCrumbs({ pathname: '/admin/users', routeId: '/admin/users', root: ROOT, pageRoutes: new Set(['/admin/users']) });
		expect(crumbs[1]).toEqual({ label: 'Admin', href: '' });
	});

	test('route labels, segment labels and lent labels', () => {
		const crumbs = buildCrumbs({
			pathname: '/apps/42/new',
			routeId: '/apps/[app]/new',
			root: ROOT,
			pageRoutes: new Set(['/apps']),
			routeLabels: { '/apps': 'Applications' },
			segmentLabels: { new: 'Create' },
			lent: (path) => path === '/apps/42' ? 'Shop front' : undefined
		});
		expect(crumbs.map((crumb) => crumb.label)).toEqual(['Console', 'Applications', 'Shop front', 'Create']);
	});

	test('an error page has no route id: every segment is taken as typed', () => {
		const crumbs = buildCrumbs({ pathname: '/nowhere', routeId: null, root: ROOT, pageRoutes: new Set() });
		expect(crumbs[1]?.label).toBe('nowhere');
	});
});

describe('Crumbs', () => {
	test('the last crumb is the current page and does not navigate', () => {
		const { target } = render(Crumbs, { crumbs: [ROOT, { label: 'Admin', href: '' }, { label: 'Users', href: '/admin/users' }] });
		expect(target.querySelector('nav')?.getAttribute('aria-label')).toBe('Breadcrumbs');
		expect(target.querySelectorAll('a').length).toBe(1);
		expect(target.querySelector('[aria-current="page"]')?.textContent).toBe('Users');
		expect(target.querySelector('.plain')?.textContent).toBe('Admin');
	});
});
