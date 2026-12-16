<!-- Copyright (c) 2022-2026 Belikhun
     @license MIT (see LICENSE at the repository root) -->

<script lang="ts">
	import type { Snippet } from "svelte";
	import { onMount, untrack } from "svelte";
	import type { ScrollAlign, ScrollTarget, ScrollableController } from "../scrollable";
	import { isScrollableDebug } from "../scrollable";

	/**
	 * Smooth scrolling and overlay scrollbars, ported from the legacy library's
	 * `Scrollable`. The content scrolls both ways and each axis that overflows
	 * gets a thumb that fades in on hover; the native scrollbars are hidden.
	 * Both axes move the same way: input moves a target position that the
	 * content approaches exponentially (the osu-framework ScrollContainer
	 * model), with a bounce past the edges. A notched mouse wheel drives the
	 * axis `horizontal` picks, Shift+wheel the other one; tilt wheels and
	 * trackpads move each axis as they report. Bind `controller` to drive it
	 * from outside.
	 */
	let {
		horizontal = false,
		smooth = true,
		scrollbar = true,
		scrollout = true,
		scrollDistance = 80,
		distanceDecay = 0.02,
		clampExtension = 100,
		barSize = 10,
		disabled = false,
		debug = isScrollableDebug(),
		class: className = "",
		onscroll,
		controller = $bindable(null),
		children
	}: {
		/** The axis a notched mouse wheel scrolls; Shift+wheel scrolls the other. */
		horizontal?: boolean;
		/** Animate towards the wheel target instead of jumping. */
		smooth?: boolean;
		/** Replace the native scrollbar with the overlay thumb. */
		scrollbar?: boolean;
		/** Let the wheel reach the parent once this content is at its end. */
		scrollout?: boolean;
		/** Pixels per wheel notch. */
		scrollDistance?: number;
		/** Rate at which the target is approached; larger is snappier. */
		distanceDecay?: number;
		/** How far past the edges the target may go, which sets the bounce. */
		clampExtension?: number;
		/** Thumb thickness in pixels. */
		barSize?: number;
		disabled?: boolean;
		/**
		 * Overlay the legacy debug graphs (distance to the target per frame,
		 * frame times) and log every wheel reading to the console. Defaults to
		 * the flag `setScrollableDebug` keeps in local storage, so the gallery
		 * can turn it on for every container.
		 */
		debug?: boolean;
		class?: string;
		onscroll?: (event: Event) => void;
		controller?: ScrollableController | null;
		children?: Snippet;
	} = $props();

	// Clamping force when past the edges; larger is more aggressive.
	const DISTANCE_DECAY_CLAMPING = 0.024;

	const DEBUG_BAR_SIZE = 3;

	/** The animation state of one axis; both axes ease and bounce on their own. */
	interface Axis {
		horizontal: boolean;
		current: number;
		target: number;
		decay: number;
		running: boolean;
		clamping: boolean;
		overshoot: number;
	}

	let container: HTMLElement;
	let content: HTMLElement;
	let vBar: HTMLElement;
	let hBar: HTMLElement;
	let vThumb: HTMLElement;
	let hThumb: HTMLElement;

	// the axes start from the prop and move their own decay while clamping, so it is read once
	const initialDecay = untrack(() => distanceDecay);
	const vertical: Axis = { horizontal: false, current: 0, target: 0, decay: initialDecay, running: false, clamping: false, overshoot: 0 };
	const sideways: Axis = { horizontal: true, current: 0, target: 0, decay: initialDecay, running: false, clamping: false, overshoot: 0 };
	const AXES = [vertical, sideways];

	let verticalExtent = 0;
	let horizontalExtent = 0;
	let currentClampV = 0;
	let currentClampH = 0;
	let frame: number | null = null;
	let lastFrameTime = 0;
	let vHideTimer: ReturnType<typeof setTimeout> | null = null;
	let hHideTimer: ReturnType<typeof setTimeout> | null = null;
	let updateLock = false;
	let debugDistance: HTMLElement | undefined = $state();
	let debugFrames: HTMLElement | undefined = $state();
	let inputFrame = false;

	let vHidden = $state(false);
	let vGone = $state(true);
	let hHidden = $state(false);
	let hGone = $state(true);
	let scrolling = $state(false);

	/** The axis the mouse wheel drives. */
	const wheelAxis = $derived(horizontal ? sideways : vertical);

	function extentOf(axis: Axis): number {
		return axis.horizontal ? horizontalExtent : verticalExtent;
	}

	function positionOf(axis: Axis): number {
		return axis.horizontal ? content.scrollLeft : content.scrollTop;
	}

	function setPosition(axis: Axis, value: number): void {
		if (axis.horizontal) {
			content.scrollLeft = value;
		} else {
			content.scrollTop = value;
		}
	}

	function clampTo(axis: Axis, position: number, extension = 0): number {
		return Math.max(Math.min(position, extentOf(axis) + extension), -extension);
	}

	function lerp(start: number, final: number, amount: number): number {
		return start + (final - start) * amount;
	}

	function almostEquals(a: number, b: number, difference = Number.EPSILON): boolean {
		return Math.abs(a - b) <= difference;
	}

	/** An axis at rest follows the real scroll position (thumb drags, keyboard, find in page). */
	function syncPosition(): void {
		for (const axis of AXES) {
			if (!axis.running) {
				axis.current = axis.target = positionOf(axis);
			}
		}
	}

	function anyClamping(): boolean {
		return vertical.clamping || sideways.clamping;
	}

	/** Re-measure the extents; true when they changed. */
	function updateState(): boolean {
		const { width, height } = content.getBoundingClientRect();
		const horz = content.scrollWidth - width;
		const vert = content.scrollHeight - height;

		if (horizontalExtent === horz && verticalExtent === vert) {
			return false;
		}

		horizontalExtent = horz;
		verticalExtent = vert;

		return true;
	}

	async function updateScrollState(): Promise<void> {
		if (updateLock) {
			return;
		}

		updateLock = true;
		await new Promise(requestAnimationFrame);

		if (content) {
			updateState();
			updateScrollbar();
		}

		updateLock = false;
	}

	function updateScrollbar(): void {
		if (!scrollbar || !content) {
			return;
		}

		const width = content.offsetWidth;
		const height = content.offsetHeight;
		const scrollWidth = content.scrollWidth + Math.abs(currentClampH);
		const scrollHeight = content.scrollHeight + Math.abs(currentClampV);
		const barWidth = hBar.getBoundingClientRect().width;
		const barHeight = vBar.getBoundingClientRect().height;
		const top = content.scrollTop;
		const left = content.scrollLeft;
		const rangeWidth = scrollWidth - width - Math.abs(currentClampH);
		const rangeHeight = scrollHeight - height - Math.abs(currentClampV);
		const thumbWidth = (width / scrollWidth) * barWidth;
		const thumbHeight = (height / scrollHeight) * barHeight;

		if (!almostEquals(height, scrollHeight, 1.001)) {
			if (vHideTimer) {
				clearTimeout(vHideTimer);
			}

			vHidden = false;
			vGone = false;
			vThumb.style.height = `${thumbHeight}px`;
			vThumb.style.top = `${(top / rangeHeight) * (barHeight - thumbHeight)}px`;
		} else if (!anyClamping()) {
			vHidden = true;

			if (vHideTimer) {
				clearTimeout(vHideTimer);
			}

			vHideTimer = setTimeout(() => (vGone = true), 1000);
		}

		if (!almostEquals(width, scrollWidth, 1.001)) {
			if (hHideTimer) {
				clearTimeout(hHideTimer);
			}

			hHidden = false;
			hGone = false;
			hThumb.style.width = `${thumbWidth}px`;
			hThumb.style.left = `${(left / rangeWidth) * (barWidth - thumbWidth)}px`;
		} else if (!anyClamping()) {
			hHidden = true;

			if (hHideTimer) {
				clearTimeout(hHideTimer);
			}

			hHideTimer = setTimeout(() => (hGone = true), 1000);
		}

		scrolling = top > 5;
	}

	function onContentScroll(event: Event): void {
		syncPosition();
		updateScrollbar();
		onscroll?.(event);
	}

	interface WheelInput {
		precise: boolean;
		/** Notches (mouse) or pixels (trackpad) per axis, positive towards the end. */
		x: number;
		y: number;
	}

	/**
	 * A mouse wheel reports whole notches, a trackpad arbitrary pixels, and
	 * the two scroll differently: notches move by `scrollDistance`, pixels
	 * move as they are. The legacy `wheelDelta` fields are the source where
	 * they exist, read exactly as the legacy library's Scrollable read them: a
	 * notch is 120, anything else is a precise device and the field is the
	 * amount. The standard `deltaY`/`deltaX` are pixels on a scale each
	 * platform picks (100 a notch on Windows, 53 on Linux, accelerated on
	 * macOS), so sizing a notch from them scrolls half or three times as far
	 * as the legacy scroller on the same mouse. Without the fields, the
	 * standard deltas and their mode stand in.
	 */
	function readWheel(event: WheelEvent): WheelInput {
		const legacy = event as WheelEvent & { wheelDelta?: number; wheelDeltaX?: number; wheelDeltaY?: number };

		if (typeof legacy.wheelDelta === "number") {
			const precise = Math.abs(legacy.wheelDelta) % 60 !== 0;
			const x = -(legacy.wheelDeltaX ?? 0);
			const y = -(legacy.wheelDeltaY ?? legacy.wheelDelta);

			return precise
				? { precise, x, y }
				: { precise, x: x / 120, y: y / 120 };
		}

		const lines = event.deltaMode === WheelEvent.DOM_DELTA_LINE;
		const largest = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
		const precise = !lines && Math.abs(largest) % 100 !== 0 && Math.abs(largest) < 100;

		if (precise) {
			return {
				precise,
				x: lines ? event.deltaX * 16 : event.deltaX,
				y: lines ? event.deltaY * 16 : event.deltaY
			};
		}

		return {
			precise,
			x: lines ? event.deltaX / 3 : event.deltaX / 100,
			y: lines ? event.deltaY / 3 : event.deltaY / 100
		};
	}

	function logWheel(event: WheelEvent, wheel: WheelInput): void {
		const legacy = event as WheelEvent & { wheelDelta?: number; wheelDeltaX?: number; wheelDeltaY?: number };

		console.debug("[scrollable] wheel", {
			deltaMode: event.deltaMode,
			deltaX: event.deltaX,
			deltaY: event.deltaY,
			wheelDelta: legacy.wheelDelta,
			wheelDeltaX: legacy.wheelDeltaX,
			wheelDeltaY: legacy.wheelDeltaY,
			precise: wheel.precise,
			x: wheel.x,
			y: wheel.y,
			target: wheelAxis.target,
			current: wheelAxis.current,
			extent: extentOf(wheelAxis)
		});
	}

	/** Whether moving an axis by `delta` would move it at all. */
	function canMove(axis: Axis, delta: number): boolean {
		const extent = extentOf(axis);

		return delta !== 0
			&& extent > 0
			&& ((delta > 0 && axis.current < extent) || (delta < 0 && axis.current > 0));
	}

	/**
	 * Route a wheel event to the axes. A notched wheel drives the wheel axis,
	 * or the other one with Shift; a tilt wheel's sideways notches drive the
	 * horizontal axis. A trackpad's pixels move each axis as the fingers did.
	 */
	function onWheel(event: WheelEvent): void {
		if (event.ctrlKey || disabled) {
			return;
		}

		const wheel = readWheel(event);
		const moves = new Map<Axis, number>();

		if (debug) {
			logWheel(event, wheel);
		}

		const add = (axis: Axis, amount: number): void => {
			if (amount !== 0) {
				moves.set(axis, (moves.get(axis) ?? 0) + amount);
			}
		};

		if (wheel.precise) {
			add(vertical, wheel.y);
			add(sideways, wheel.x);
		} else {
			const notched = event.shiftKey
				? (wheelAxis === vertical ? sideways : vertical)
				: wheelAxis;

			// Some browsers already turn Shift+wheel into a sideways delta.
			if (event.shiftKey && wheel.y === 0) {
				add(sideways, wheel.x);
			} else {
				add(notched, wheel.y);
				add(sideways, wheel.x);
			}
		}

		// Only the wheel axis springs at an edge; the other one has to have room.
		for (const axis of [...moves.keys()]) {
			if (axis !== wheelAxis && extentOf(axis) <= 0) {
				moves.delete(axis);
			}
		}

		if (moves.size === 0) {
			return;
		}

		const movable = [...moves].some(([axis, amount]) => canMove(axis, amount));

		// At an edge the content still springs past it and back; the wheel
		// also reaches the parent, so an outer scroller moves on as well.
		if (!scrollout || movable) {
			event.stopPropagation();
		}

		event.preventDefault();

		for (const [axis, amount] of moves) {
			const distance = wheel.precise ? amount : scrollDistance * amount;

			if (smooth) {
				animateTo(axis, axis.target + distance, wheel.precise);
			} else {
				setPosition(axis, Math.max(0, Math.min(extentOf(axis), positionOf(axis) + distance)));
			}
		}
	}

	function animateTo(axis: Axis, value: number, precise = false): void {
		if (disabled) {
			return;
		}

		if (!axis.running) {
			axis.current = positionOf(axis) + (axis.clamping ? -axis.overshoot : 0);
		}

		axis.decay = precise ? 0.05 : distanceDecay;
		axis.target = clampTo(axis, value, clampExtension);
		axis.running = true;
		inputFrame = true;
		start();
	}

	function start(): void {
		if (frame !== null) {
			return;
		}

		// The first elapsed-time reading needs one frame to settle.
		lastFrameTime = performance.now();
		frame = requestAnimationFrame(() => {
			lastFrameTime = performance.now();
			frame = requestAnimationFrame(step);
		});
	}

	function stop(): void {
		if (frame !== null) {
			cancelAnimationFrame(frame);
			frame = null;
		}

		for (const axis of AXES) {
			axis.running = false;
			axis.clamping = false;
			axis.overshoot = 0;
		}

		content.style.transform = "";
		currentClampH = 0;
		currentClampV = 0;
	}

	/** One axis one frame: approach the target, bounce back when past an edge. */
	function stepAxis(axis: Axis, elapsed: number): void {
		const extent = extentOf(axis);
		let decay = axis.decay;

		if (axis.current !== clampTo(axis, axis.current) && axis.target !== clampTo(axis, axis.target, -0.01)) {
			axis.target = clampTo(axis, axis.target, clampExtension);

			if ((axis.current < axis.target && axis.target < 0) || (axis.current > axis.target && axis.target > extent)) {
				decay = DISTANCE_DECAY_CLAMPING * 2;
			}

			axis.target = lerp(clampTo(axis, axis.target), axis.target, Math.exp(-(DISTANCE_DECAY_CLAMPING * elapsed)));

			const clamped = clampTo(axis, axis.target);

			if (almostEquals(clamped, axis.target)) {
				axis.target = clamped;
			}

			axis.clamping = true;
		} else {
			axis.clamping = false;
		}

		axis.current = lerp(axis.target, axis.current, Math.exp(-(decay * elapsed)));

		if (almostEquals(axis.current, axis.target, 0.00001)) {
			axis.current = axis.target;
			axis.running = false;
			axis.clamping = false;
		}

		setPosition(axis, Math.max(0, Math.min(axis.current, extent)));

		// The browser cannot scroll past the edge, so the overshoot is a transform.
		axis.overshoot = axis.clamping
			? -(axis.current < 0 ? axis.current : axis.current - extent)
			: 0;
	}

	/** One bar per frame on a debug graph, the oldest dropping off the left. */
	function plot(graph: HTMLElement | undefined, value: number, color?: string): void {
		if (!graph) {
			return;
		}

		const bar = document.createElement("span");

		bar.style.width = `${DEBUG_BAR_SIZE}px`;
		bar.style.height = `${DEBUG_BAR_SIZE + value}px`;

		if (color) {
			bar.classList.add(color);
		}

		graph.appendChild(bar);

		const maxBars = Math.floor(container.clientWidth / DEBUG_BAR_SIZE);

		while (graph.childElementCount > maxBars) {
			graph.removeChild(graph.firstChild!);
		}
	}

	function step(): void {
		const now = performance.now();
		const elapsed = now - lastFrameTime;

		lastFrameTime = now;

		for (const axis of AXES) {
			if (axis.running) {
				stepAxis(axis, elapsed);
			}
		}

		if (debug) {
			const distance = Math.abs(wheelAxis.current - wheelAxis.target);

			plot(debugDistance, distance, wheelAxis.clamping ? "red" : inputFrame ? "green" : undefined);
			plot(debugFrames, elapsed, "orange");
		}

		inputFrame = false;

		currentClampH = sideways.overshoot;
		currentClampV = vertical.overshoot;

		if (anyClamping()) {
			content.style.transform = `translate(${currentClampH.toFixed(5)}px, ${currentClampV.toFixed(5)}px)`;
			updateScrollbar();
		} else {
			content.style.transform = "";
		}

		frame = vertical.running || sideways.running
			? requestAnimationFrame(step)
			: null;
	}

	// ── thumb dragging ────────────────────────────────────────────────────

	let dragging: "v" | "h" | null = null;
	let dragOffset = { x: 0, y: 0 };
	let dragTicking = false;

	function dragStart(event: MouseEvent, which: "v" | "h"): void {
		event.preventDefault();
		dragging = which;

		const rect = (event.target as HTMLElement).getBoundingClientRect();

		dragOffset = { x: event.clientX - rect.left, y: event.clientY - rect.top };
		window.addEventListener("mousemove", dragUpdate);
		window.addEventListener("mouseup", dragEnd);
	}

	function dragUpdate(event: MouseEvent): void {
		if (!dragging || dragTicking) {
			return;
		}

		event.preventDefault();
		dragTicking = true;

		requestAnimationFrame(() => {
			if (dragging === "v") {
				const bar = vBar.getBoundingClientRect();
				const thumb = vThumb.getBoundingClientRect();
				const top = bar.top + dragOffset.y;
				const bottom = bar.top + bar.height - (thumb.height - dragOffset.y);
				const ratio = Math.max(0, Math.min((event.clientY - top) / (bottom - top), 1));

				content.scrollTop = Math.min(verticalExtent, verticalExtent * ratio);
			} else if (dragging === "h") {
				const bar = hBar.getBoundingClientRect();
				const thumb = hThumb.getBoundingClientRect();
				const left = bar.left + dragOffset.x;
				const right = bar.left + bar.width - (thumb.width - dragOffset.x);
				const ratio = Math.max(0, Math.min((event.clientX - left) / (right - left), 1));

				content.scrollLeft = Math.min(horizontalExtent, horizontalExtent * ratio);
			}

			dragTicking = false;
		});
	}

	function dragEnd(): void {
		dragging = null;
		window.removeEventListener("mousemove", dragUpdate);
		window.removeEventListener("mouseup", dragEnd);
	}

	// ── programmatic scrolling ────────────────────────────────────────────

	const outQuart = (t: number): number => 1 - Math.pow(1 - t, 4);

	/** Ease both axes to a point; a bare number means the wheel axis. */
	function scrollTo(position: number | ScrollTarget, { duration = 0.6 }: { duration?: number } = {}): Promise<void> {
		const to: ScrollTarget = typeof position === "number"
			? (horizontal ? { left: position } : { top: position })
			: position;
		stop();

		const beginTop = content.scrollTop;
		const beginLeft = content.scrollLeft;

		return new Promise((resolve) => {
			const startTime = performance.now();

			const tick = (now: number): void => {
				const ratio = duration <= 0 ? 1 : Math.min(1, (now - startTime) / (duration * 1000));
				const eased = outQuart(ratio);

				if (to.top !== undefined) {
					content.scrollTop = beginTop + (to.top - beginTop) * eased;
				}

				if (to.left !== undefined) {
					content.scrollLeft = beginLeft + (to.left - beginLeft) * eased;
				}

				if (ratio < 1) {
					requestAnimationFrame(tick);
				} else {
					syncPosition();
					resolve();
				}
			};

			requestAnimationFrame(tick);
		});
	}

	function align(offset: number, size: number, viewport: number, how: ScrollAlign): number {
		if (how === "center") {
			return offset - (viewport - size) / 2;
		}

		if (how === "end") {
			return offset - viewport + size;
		}

		return offset;
	}

	/**
	 * Bring a descendant into view on both axes; `inline: "nearest"` (the
	 * default) leaves the horizontal position alone when the element is
	 * already visible.
	 */
	function scrollIntoView(element: HTMLElement, { block = "center", inline = "nearest", duration = 0.6 }: { block?: ScrollAlign | "nearest"; inline?: ScrollAlign | "nearest"; duration?: number } = {}): Promise<void> {
		updateState();

		const contentRect = content.getBoundingClientRect();
		const rect = element.getBoundingClientRect();
		const relativeTop = rect.top - contentRect.top + content.scrollTop;
		const relativeLeft = rect.left - contentRect.left + content.scrollLeft;
		const target: ScrollTarget = {};

		if (block === "nearest") {
			// Only as far as needed to show it: up to its top, or down to its bottom.
			if (relativeTop < content.scrollTop) {
				target.top = Math.max(0, relativeTop);
			} else if (relativeTop + rect.height > content.scrollTop + content.clientHeight) {
				target.top = Math.min(relativeTop + rect.height - content.clientHeight, verticalExtent);
			}
		} else {
			target.top = Math.max(0, Math.min(align(relativeTop, rect.height, content.clientHeight, block), verticalExtent));
		}

		if (inline === "nearest") {
			const visible = relativeLeft >= content.scrollLeft && relativeLeft + rect.width <= content.scrollLeft + content.clientWidth;

			if (!visible) {
				target.left = Math.max(0, Math.min(relativeLeft, horizontalExtent));
			}
		} else {
			target.left = Math.max(0, Math.min(align(relativeLeft, rect.width, content.clientWidth, inline), horizontalExtent));
		}

		return scrollTo(target, { duration });
	}

	/** Ease one axis to an edge with the wheel physics. */
	function toEdge(horz: boolean, end: boolean): void {
		const axis = horz ? sideways : vertical;
		const position = end ? extentOf(axis) : 0;

		if (smooth) {
			animateTo(axis, position);
		} else {
			setPosition(axis, position);
		}
	}

	onMount(() => {
		const resize = new ResizeObserver(() => void updateScrollState());
		const observed = new WeakSet<Element>();

		// Children resizing changes the extent without the content's own box moving.
		const observeChildren = (): void => {
			for (const child of content.children) {
				if (!observed.has(child)) {
					observed.add(child);
					resize.observe(child);
				}
			}
		};

		const mutations = new MutationObserver(observeChildren);

		resize.observe(content);
		mutations.observe(content, { childList: true });
		observeChildren();
		void updateScrollState();

		controller = {
			get content() {
				return content;
			},
			get scrollTop() {
				return content.scrollTop;
			},
			get scrollLeft() {
				return content.scrollLeft;
			},
			scrollTo,
			scrollIntoView,
			toTop: () => toEdge(false, false),
			toBottom: () => toEdge(false, true),
			toLeft: () => toEdge(true, false),
			toRight: () => toEdge(true, true),
			update: () => void updateScrollState()
		};

		return () => {
			resize.disconnect();
			mutations.disconnect();
			dragEnd();

			if (frame !== null) {
				cancelAnimationFrame(frame);
			}

			controller = null;
		};
	});
</script>

<!-- pointer-only extras: hovering wakes the overlay thumbs and a thumb can be dragged;
     the keyboard scrolls the native scroller underneath, so no role is needed -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="scrollable {className}"
	class:custom={scrollbar}
	class:horizontal
	bind:this={container}
	style:--scrollbar-size="{barSize}px"
	onmouseenter={updateScrollbar}
>
	<div class="scrollbar vertical" class:hide={vHidden} class:none={vGone} bind:this={vBar}>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="thumb" bind:this={vThumb} onmousedown={(event) => dragStart(event, "v")}></div>
	</div>
	<div class="scrollbar horizontal" class:hide={hHidden} class:none={hGone} bind:this={hBar}>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="thumb" bind:this={hThumb} onmousedown={(event) => dragStart(event, "h")}></div>
	</div>
	<div class="content" class:scrolling bind:this={content} onscroll={onContentScroll} onwheel={onWheel}>
		{@render children?.()}
	</div>
	{#if debug}
		<div class="debug-graph" bind:this={debugDistance}></div>
		<div class="debug-graph frames" bind:this={debugFrames}></div>
	{/if}
</div>

<style lang="scss">
	.scrollable {
		position: relative;
		display: flex;
		flex-direction: column;
		min-height: 0;
		overflow: hidden;
		--scrollbar-size: 0.625rem;
		--idle-color: transparent;
		--show-color: color-mix(in srgb, var(--text-secondary) 50%, transparent);
		--hover-color: color-mix(in srgb, var(--text) 50%, transparent);
		--active-color: color-mix(in srgb, var(--text) 60%, transparent);

		&.custom > .content {
			scrollbar-width: none;

			&::-webkit-scrollbar {
				display: none;
			}
		}

		&:not(.custom) > .scrollbar {
			display: none;
		}
	}

	// Internal parts go through the root with a child selector: a caller's
	// own class on the root (`class="content"`) must not pick up their rules.
	.scrollable > .scrollbar {
		position: absolute;
		top: 0;
		right: 0;
		bottom: 0;
		width: var(--scrollbar-size);
		margin: 0.3125rem;
		z-index: 2;
		overflow: hidden;

		&.none {
			display: none;
		}

		&.horizontal {
			top: unset;
			left: 0;
			right: 0;
			width: unset;
			height: var(--scrollbar-size);
		}

		// the thumb is half the track at rest and fills it under the pointer
		.thumb {
			position: absolute;
			top: 0;
			right: 0;
			width: 50%;
			border-radius: 1.5rem;
			background-color: var(--idle-color);
			transition:
				width 0.8s ease-out 0.2s,
				height 0.8s ease-out 0.2s,
				background-color 0.8s ease 0.2s;

			&:hover {
				width: 100%;
				background-color: var(--hover-color);
			}

			&:active {
				width: 100%;
				background-color: var(--active-color);
			}
		}

		&.hide .thumb {
			background-color: transparent;
		}

		&.horizontal .thumb {
			top: unset;
			right: unset;
			left: 0;
			bottom: 0;
			height: 50%;

			&:hover,
			&:active {
				width: auto;
				height: 100%;
			}
		}
	}

	.scrollable:hover > .scrollbar .thumb {
		transition:
			width 0.2s ease-out,
			height 0.2s ease-out,
			background-color 0.2s ease;
		background-color: var(--show-color);
	}

	// the legacy graphs: distance to the target per frame (red while clamping,
	// green on the frame after an input) above the frame times
	.scrollable > .debug-graph {
		position: absolute;
		right: 0;
		bottom: 0;
		display: flex;
		align-items: flex-end;
		z-index: 3;
		pointer-events: none;

		&.frames {
			bottom: 6.25rem;
		}

		// the bars are created by hand per frame, so they carry no scope class
		> :global(span) {
			display: inline-block;
			background-color: blue;
		}

		> :global(span.red) {
			background-color: red;
		}

		> :global(span.green) {
			background-color: green;
		}

		> :global(span.orange) {
			background-color: orange;
		}
	}

	// flex-sized rather than `height: 100%`, so the box scrolls inside a parent
	// whose height comes from flex or max-height alone (the error dialog)
	.scrollable > .content {
		position: relative;
		flex: 1 1 auto;
		width: 100%;
		min-height: 0;
		overflow: auto;
		transition: transform 0.1s linear;
	}
</style>
