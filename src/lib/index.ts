// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

/**
 * The kit's barrel: every component, service and type. Deep paths
 * (`@belikhun/luna-ui-kit/components/Btn.svelte`) reach the same files.
 */

// components
export { default as Btn } from './components/Btn.svelte';
export { default as ButtonGroup } from './components/ButtonGroup.svelte';
export { default as CalendarGraph } from './components/CalendarGraph.svelte';
export { default as CellStack } from './components/CellStack.svelte';
export { default as ChartPanel } from './components/ChartPanel.svelte';
export { default as Checkbox } from './components/Checkbox.svelte';
export { default as ConfirmModal } from './components/ConfirmModal.svelte';
export { default as ContextMenu } from './components/ContextMenu.svelte';
export { default as CopyValue } from './components/CopyValue.svelte';
export { default as DataTable } from './components/DataTable.svelte';
export { default as DateTime } from './components/DateTime.svelte';
export { default as DetailPanel } from './components/DetailPanel.svelte';
export { default as DistributionBar } from './components/DistributionBar.svelte';
export { default as Dropdown } from './components/Dropdown.svelte';
export { default as Flash } from './components/Flash.svelte';
export { default as Flashbar } from './components/Flashbar.svelte';
export { default as FormGrid } from './components/FormGrid.svelte';
export { default as Icon } from './components/Icon.svelte';
export { default as ImageViewer } from './components/ImageViewer.svelte';
export { default as InfoGrid } from './components/InfoGrid.svelte';
export { default as InfoPopover } from './components/InfoPopover.svelte';
export { default as LanguagePicker } from './components/LanguagePicker.svelte';
export { default as MiniBars } from './components/MiniBars.svelte';
export { default as MiniSpark } from './components/MiniSpark.svelte';
export { default as Modal } from './components/Modal.svelte';
export { default as MultiSelect } from './components/MultiSelect.svelte';
export { default as OrderableList } from './components/OrderableList.svelte';
export { default as OverviewBar } from './components/OverviewBar.svelte';
export { default as OverviewCell } from './components/OverviewCell.svelte';
export { default as PageHeader } from './components/PageHeader.svelte';
export { default as PagingBar } from './components/PagingBar.svelte';
export { default as Panel } from './components/Panel.svelte';
export { default as ProgressBar } from './components/ProgressBar.svelte';
export { default as ProgressTree } from './components/ProgressTree.svelte';
export { default as RankedList } from './components/RankedList.svelte';
export { default as RefreshControl } from './components/RefreshControl.svelte';
export { default as ResourceIdValue } from './components/ResourceIdValue.svelte';
export { default as ResourceTable } from './components/ResourceTable.svelte';
export { default as ScreenLink } from './components/ScreenLink.svelte';
export { default as SearchInput } from './components/SearchInput.svelte';
export { default as SegmentedControl } from './components/SegmentedControl.svelte';
export { default as ScrollableContainer } from './components/ScrollableContainer.svelte';
export { default as Select } from './components/Select.svelte';
export { default as SeriesTable } from './components/SeriesTable.svelte';
export { default as ShellGlyph } from './components/ShellGlyph.svelte';
export { default as Slider } from './components/Slider.svelte';
export { default as Spinner } from './components/Spinner.svelte';
export { default as SplitBtn } from './components/SplitBtn.svelte';
export { default as StackedBars } from './components/StackedBars.svelte';
export { default as StatGrid } from './components/StatGrid.svelte';
export { default as StatTile } from './components/StatTile.svelte';
export { default as AnimatedNumber } from './components/AnimatedNumber.svelte';
export { default as StatusBadge } from './components/StatusBadge.svelte';
export { default as Tabs } from './components/Tabs.svelte';
export { default as TimeSeriesChart } from './components/TimeSeriesChart.svelte';
export { default as Toggle } from './components/Toggle.svelte';
export { default as TriangleBackground } from './components/TriangleBackground.svelte';
export { default as TooltipHost } from './components/TooltipHost.svelte';
export { default as Wizard } from './components/Wizard.svelte';
export { default as WizardModal } from './components/WizardModal.svelte';

// the console frame
export { default as ConsoleShell } from './shell/ConsoleShell.svelte';
export { default as SideNav } from './shell/SideNav.svelte';
export { default as Crumbs } from './shell/Crumbs.svelte';
export * from './shell/nav';
export * from './shell/crumbs';

// services and settings
export * from './config';
export * from './i18n.svelte';
export * from './clock.svelte';
export * from './scrollable';
export * from './tooltip.svelte';
export * from './notifications.svelte';
export * from './progress';
export * from './crumbs.svelte';
export * from './chartgroup.svelte';
export * from './clipboard';
export * from './keys';
export * from './palette';
export * from './format';
export * from './resourceid';
export * from './search/match';

// component helpers and types
export * from './components/calendargraph';
export * from './components/contextmenu';
export * from './components/datetime';
export * from './components/distribution';
export * from './components/grid';
export * from './components/ranked';
export * from './components/refresh';
export * from './components/segmented';
export * from './components/stattile';
export * from './components/animatednumber';
export * from './components/statusbadge';
export * from './components/table';
export * from './components/wizardmodal';

// names two modules share: the chart's moment reading and the dropdown's item
export type { SeriesUnit, Series, SeriesStyle, ChartMarker, ChartBand, ChartThreshold } from './components/chart';
export {
	CHART_SLOTS,
	STATUS_CLASS_COLORS,
	PERCENTILE_COLORS,
	seriesColors,
	unitScale,
	fmtCompact,
	fmtValue,
	niceTicks,
	unitTicks,
	fmtTick,
	timeTicks,
	fmtTimeTick,
	timestamps,
	nearestIndex,
	valueAt,
	describeMoment,
	fmtMoment as fmtChartMoment
} from './components/chart';
export type { Item as MenuItem } from './components/menu';
export { toMenuItems } from './components/menu';
