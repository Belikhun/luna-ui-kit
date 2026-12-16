<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import Icon from '../components/Icon.svelte';
	import ScrollableContainer from '../components/ScrollableContainer.svelte';
	import { t } from '../i18n.svelte';
	import { tooltip } from '../tooltip.svelte';
	import type { NavItem, NavSection } from './nav';

	/**
	 * The side menu: the app's name on top with the collapse button beside
	 * it, one block per section under a bold title, hairline rules between
	 * sections, and the open screen marked by colour and weight alone.
	 * Collapsed it is a 3rem rail that still lists every screen as its icon,
	 * named by the kit tooltip and by `aria-label`.
	 */
	let {
		sections,
		active,
		title,
		homeHref = '/',
		collapsed = $bindable(false),
		ontoggle,
		attrs
	}: {
		sections: NavSection[];
		/** The item the current page belongs to (`activeItem`) */
		active: NavItem | null;
		/** The menu's heading, and its accessible name */
		title: string;
		homeHref?: string;
		collapsed?: boolean;
		/** Replaces the built-in toggle; the parent then owns `collapsed` */
		ontoggle?: () => void;
		/** Extra attributes on the `<nav>` element */
		attrs?: Record<string, string>;
	} = $props();

	const toggleLabel = $derived(collapsed ? t('kit.shell.expand') : t('kit.shell.collapse'));

	function toggle(): void {
		if (ontoggle) {
			ontoggle();

			return;
		}

		collapsed = !collapsed;
	}
</script>

<nav class="sidenav" class:collapsed aria-label={title} {...attrs}>
	<button
		type="button"
		class="collapse"
		aria-label={toggleLabel}
		aria-expanded={!collapsed}
		use:tooltip={{ content: () => toggleLabel, position: collapsed ? 'right' : 'top' }}
		onclick={toggle}
	>
		<Icon name={collapsed ? 'rightFromLine' : 'leftFromLine'} size="0.875rem" style="solid" />
	</button>

	<ScrollableContainer class="scroll">
		<div class="list">
			{#if !collapsed}
				<div class="navhead"><a href={homeHref}>{title}</a></div>
			{/if}

			{#each sections as section, index (index)}
				{#if index > 0}<hr />{/if}
				<div class="group">
					{#if !collapsed}
						<div class="gt">{section.title}</div>
					{/if}
					{#each section.items as item (item.href)}
						<a
							class="nl"
							class:active={item === active}
							href={item.href}
							aria-current={item === active ? 'page' : undefined}
							aria-label={collapsed ? item.label : undefined}
							use:tooltip={{ content: () => (collapsed ? item.label : ''), position: 'right' }}
							{...item.attrs}
						>
							<Icon name={item.icon} size="1rem" style="solid" />
							{#if !collapsed}
								<span class="label">{item.label}</span>
								{#if item.soon}<span class="soon">{t('kit.shell.soon')}</span>{/if}
							{/if}
						</a>
					{/each}
				</div>
			{/each}
		</div>
	</ScrollableContainer>
</nav>

<style lang="scss">
	// panel background, a chrome rule on the right, 28px rows inset 20px/8px,
	// hr between groups, and an active item that is simply blue and bold:
	// there is no rail or fill behind it
	.sidenav {
		position: relative;
		width: var(--nav-w);
		flex: none;
		background: var(--bg-panel);
		border-right: 0.1rem solid var(--border-nav);
		display: flex;
		flex-direction: column;

		> :global(.scroll) {
			flex: 1;
			min-height: 0;
		}

		hr {
			border: none;
			border-top: 0.1rem solid var(--border-nav);
			margin: 1.25rem 0;
		}
	}

	.list {
		padding: 0 1rem 1.5rem 1.25rem;
	}

	// centred on the navhead's text line (1.25rem padding + half of its 1.375rem
	// line box) so the chevron and the title share a baseline
	.collapse {
		@include bare-button;

		position: absolute;
		top: 1.9375rem;
		right: 0.75rem;
		z-index: 3;
		transform: translateY(-50%);
		display: inline-flex;
		color: var(--text);
		padding: 0.25rem;
		border-radius: 0.5rem;

		&:hover {
			color: var(--link);
			background: var(--bg-hover);
		}

		&:focus-visible {
			@include focus-ring;
		}
	}

	.navhead {
		font-weight: 700;
		font-size: 1.125rem;
		line-height: 1.375rem;
		padding: 1.25rem 2.75rem 1.25rem 0.5rem;

		// chrome link, so it opts out of the global in-content underline
		a {
			color: var(--text-heading);
			text-decoration: none;

			&:hover {
				color: var(--link);
			}

			&:focus-visible {
				@include focus-ring;
			}
		}
	}

	.gt {
		font-size: 0.875rem;
		font-weight: 700;
		color: var(--text-heading);
		padding: 0.25rem 0.5rem;
	}

	.nl {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		color: var(--text);
		padding: 0.25rem 0.5rem;
		font-size: 0.875rem;
		line-height: 1.25rem;
		border-radius: 0.5rem;
		text-decoration: none;

		&:hover {
			color: var(--link);
			background: var(--bg-hover);
		}

		&:focus-visible {
			@include focus-ring;
		}

		// the active item is marked with colour and weight alone
		&.active {
			color: var(--link);
			font-weight: 700;
		}

		.label {
			@include ellipsis;

			flex: 1;
		}
	}

	.soon {
		flex: none;
		font-size: 0.6875rem;
		font-weight: 700;
		color: var(--text-secondary);
		border: var(--hairline) solid var(--border);
		border-radius: 0.5rem;
		padding: 0 0.375rem;
	}

	// the rail: every screen stays, as its icon alone, under the toggle
	.sidenav.collapsed {
		.list {
			padding: 3.5rem 0.25rem 1.5rem;
		}

		.collapse {
			top: 1.25rem;
			right: auto;
			left: 50%;
			transform: translate(-50%, -50%);
		}

		hr {
			margin: 0.5rem 0;
		}

		.nl {
			justify-content: center;
			padding: 0.375rem 0;
		}
	}
</style>
