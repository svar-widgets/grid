<script lang="ts">
	import { getContext } from "svelte";
	import { resize } from "../helpers/actions/resize.js";
	import { getCssName, getStyle } from "../helpers/columnWidth.js";
	import Filter from "./inlineFilters/Filter.svelte";
	import { setID, locateID } from "@svar-ui/lib-dom";
	import type { IRenderColumn } from "@svar-ui/grid-store";
	import { isColumnMenuIcon } from "@svar-ui/grid-store";
	import type { TResizeDelta } from "../helpers/actions/resize.js";
	import type {
		ICellAction,
		IColumnMenuContext,
		IInnerApi,
		TColumnStyle,
		TLayoutColumn,
		TLayoutHeaderCell,
	} from "../types.js";

	type Props = {
		cell: TLayoutHeaderCell;
		column: TLayoutColumn;
		row: number;
		lastRow: boolean;
		sortRow: boolean;
		columnStyle?: TColumnStyle | null;
		bodyHeight?: number;
		hasSplit?: number | boolean;
		deltaLeft: number;
		leftColumnsWidth?: number;
		rightColumnsWidth?: number;
		viewportWidth?: number;
	};

	let {
		cell,
		column,
		row,
		lastRow,
		sortRow,
		columnStyle,
		bodyHeight,
		hasSplit,
		deltaLeft,
		leftColumnsWidth,
		rightColumnsWidth,
		viewportWidth,
	}: Props = $props();

	const api = getContext<IInnerApi>("grid-store");

	const { sortMarks, scrollLeft } = api.getReactiveState();

	const columnMenuStore = getContext<IColumnMenuContext | undefined>(
		"grid-column-menu"
	);

	const showColumnIcon = $derived(
		columnMenuStore &&
			isColumnMenuIcon(columnMenuStore.menuColumns, column.id!)
	);

	let start: number;

	let sortMark = $derived($sortMarks[column.id!]);

	function down(node: HTMLElement) {
		start = cell.flexgrow
			? (node.parentNode as HTMLElement).clientWidth
			: cell.width!;
	}

	function move({ dx }: TResizeDelta) {
		resizeColumn(dx, true);
	}

	function up({ dx }: TResizeDelta) {
		resizeColumn(dx, false);
	}

	function resizeColumn(dx: number, inProgress: boolean) {
		api.exec("resize-column", {
			id: cell.id!,
			width: Math.max(1, start + dx),
			inProgress,
		});
	}

	function sort(ev: MouseEvent | KeyboardEvent) {
		const columnMenuId =
			showColumnIcon && locateID(ev.target as Element, "data-column-id");
		if (!column.sort || cell.filter || columnMenuId) return;
		if (sortMark?.order) {
			sortMark.order = sortMark?.order === "asc" ? "desc" : "asc";
		}
		api.exec("sort-rows", {
			key: cell.id as string,
			add: ev.ctrlKey || ev.metaKey,
			order: sortMark?.order,
		});
	}
	function collapse(ev?: Event) {
		ev?.stopPropagation();
		let source = 0;
		for (let i = 0; i < row; i++) {
			if (!column.header?.[i]?._hidden) source++;
		}
		api.exec("collapse-column", { id: cell.id!, row: source });
	}

	function toggleCollapseColumn(ev: KeyboardEvent) {
		if (ev.key === "Enter") collapse();
	}

	function toggleSortColumn(ev: KeyboardEvent) {
		if (ev.key === "Enter" && !cell.filter) sort(ev);
	}

	let isCollapsed = $derived(cell.collapsed && column?.collapsed);
	const isCenterColumn = $derived(
		hasSplit && (column?.fixed === 0 || !column?.fixed)
	);

	const centerBounds = $derived.by(() => {
		if (!hasSplit || !isCenterColumn) return { visible: false, clip: "" };

		const width = cell.width || column.width;
		const x = deltaLeft + cell.left! - $scrollLeft!;
		const centerRight = viewportWidth! - rightColumnsWidth!;

		if (x + width! <= leftColumnsWidth! || x >= centerRight) {
			return { visible: false, clip: "" };
		}

		const hiddenLeft = Math.max(0, leftColumnsWidth! - x);
		const hiddenRight = Math.max(0, x + width! - centerRight);

		return {
			visible: true,
			clip:
				hiddenLeft || hiddenRight
					? `clip-path:inset(0px ${hiddenRight}px 0px ${hiddenLeft}px);`
					: "",
		};
	});

	// 1) no split: all collapsed columns render with content
	// 2) split + fixed: fixed columns render with content
	// 3) split + center: only when visible in center area (clip if partially hidden)
	const showCollapsedContent = $derived(
		!hasSplit || !isCenterColumn || centerBounds.visible
	);

	const collapsedClip = $derived(
		hasSplit && isCenterColumn && centerBounds.visible
			? centerBounds.clip
			: ""
	);

	const collapsedTextStyle = $derived.by(() => {
		if (!showCollapsedContent || !(bodyHeight! > 0)) return "";
		const center = (cell.height ?? 0) + bodyHeight! / 2;
		return `top:${center}px;max-height:${center}px;`;
	});

	let style = $derived(
		getStyle(
			cell.width,
			cell.flexgrow,
			column.fixed,
			column.left,
			cell.right ?? column.right,
			cell.height! +
				(isCollapsed && showCollapsedContent ? bodyHeight! : 0)
		) + collapsedClip
	);

	const css = $derived(
		getCssName(column as IRenderColumn, cell, columnStyle)
	);

	function getCell() {
		return Object.fromEntries(
			Object.entries(cell).filter(([key]) => key !== "cell")
		);
	}
</script>

{#if isCollapsed}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	{#if showCollapsedContent}
		<div
			class="wx-cell {css} {cell.css || ''} wx-collapsed"
			class:wx-fixed-right={column.fixed && column.fixed.right}
			{style}
			role="button"
			aria-label={`Expand column ${cell.text || ""}`}
			aria-expanded={!cell.collapsed}
			tabindex="0"
			onkeydown={toggleCollapseColumn}
			onclick={collapse}
			data-header-id={setID(column.id!)}
		>
			<div class="wx-text" style={collapsedTextStyle}>
				{cell.text || ""}
			</div>
		</div>
	{:else}
		<div
			class="wx-cell {css} {cell.css || ''} wx-collapsed"
			{style}
			aria-hidden="true"
			data-header-id={setID(column.id!)}
		></div>
	{/if}
{:else}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="wx-cell {css} {cell.css || ''}"
		class:wx-filter={cell.filter}
		class:wx-fixed-right={column.fixed && column.fixed.right}
		{style}
		onclick={sort}
		data-header-id={setID(column.id!)}
		tabindex={!cell._hidden && column.sort && !cell.filter ? 0 : undefined}
		role="columnheader"
		aria-colindex={column._colindex}
		aria-colspan={cell.colspan! > 1 ? cell.colspan : undefined}
		aria-rowspan={cell.rowspan! > 1 ? cell.rowspan : undefined}
		aria-sort={!sortMark?.order || cell.filter
			? "none"
			: sortMark?.order === "asc"
				? "ascending"
				: "descending"}
		onkeydown={toggleSortColumn}
	>
		{#if cell.collapsible}
			<!-- svelte-ignore a11y_click_events_have_key_events -->
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div
				class="wx-collapse"
				role="button"
				aria-label={cell.collapsed
					? "Expand column"
					: "Collapse column"}
				aria-expanded={!cell.collapsed}
				tabindex="0"
				onkeydown={toggleCollapseColumn}
				onclick={collapse}
			>
				<i class="wxi-angle-{cell.collapsed ? 'down' : 'right'}"></i>
			</div>
		{/if}

		{#if cell.cell}
			<cell.cell
				{api}
				cell={getCell()}
				{column}
				{row}
				onaction={({ action, data }: ICellAction) =>
					api.exec(action, data)}
			/>
		{:else if cell.filter}
			<Filter filter={cell.filter} {column} />
		{:else}
			<div class="wx-text">{cell.text || ""}</div>
		{/if}

		{#if column.resize && lastRow && !cell._hidden}
			<div
				class="wx-grip"
				role="presentation"
				use:resize={{ down, move, up, target: "column" }}
			>
				<div></div>
			</div>
		{/if}

		{#if sortRow && (column.sort || sortMark)}
			<!-- svelte-ignore a11y_click_events_have_key_events -->
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div class="wx-sort">
				{#if sortMark}
					{#if typeof sortMark.index !== "undefined"}
						<div class="wx-order">{sortMark.index + 1}</div>
					{/if}
					<i
						class="wxi-arrow-{sortMark.order === 'asc'
							? 'up'
							: 'down'}"
					></i>
				{/if}
			</div>
		{/if}
		{#if lastRow && showColumnIcon}
			<div class="wx-action" data-column-id={setID(column.id!)}>
				<i class="wxi-dots-v"></i>
			</div>
		{/if}
	</div>
{/if}

<style>
	:global(.wx-measure-cell-header),
	:global(.wx-print-cell-header),
	.wx-cell {
		padding: 8px;
		position: relative;
		display: flex;
		align-items: center;
		font-weight: var(--wx-header-font-weight);
		background: var(--wx-table-header-background);
		line-height: 20px;
	}

	.wx-cell:focus {
		outline: 1px solid var(--wx-color-primary);
		outline-offset: -1px;
	}

	/* the bar reaches the footer, so an outline there is covered by the footer line */
	.wx-cell.wx-collapsed:focus {
		outline: none;
		box-shadow: inset 0 0 0 1px var(--wx-color-primary);
	}

	:global(.wx-print-cell-header) {
		display: table-cell;
		position: static;
	}

	.wx-cell.wx-vertical {
		align-items: flex-end;
	}

	:global(.wx-measure-cell-header),
	.wx-cell:not(:last-child) {
		border-right: var(--wx-table-header-cell-border);
	}

	:global(.wx-print-cell-filter),
	.wx-cell.wx-filter {
		padding: 4px;
		z-index: 8;
	}

	:global(.wx-print-cell-header .wx-text),
	.wx-text {
		text-overflow: ellipsis;
		white-space: nowrap;
		overflow: hidden;
	}

	:global(.wx-print-cell-header.wx-vertical .wx-text),
	.wx-vertical .wx-text {
		height: 100%;
		transform: rotate(-180deg);
		writing-mode: vertical-lr;
		text-overflow: ellipsis;
		overflow: hidden;
	}

	:global(.wx-print-cell-header.wx-vertical .wx-text) {
		display: block;
	}
	.wx-cell.wx-shadow {
		clip-path: inset(0px -15px 0px 0px);
		border-right: var(--wx-table-fixed-column-border);
	}

	.wx-cell.wx-fixed-right.wx-shadow {
		border-right: var(--wx-table-cell-border);
		border-left: var(--wx-table-fixed-column-border);
	}

	.wx-cell.wx-fixed-right.wx-cell:last-child {
		border-right: none;
	}

	.wx-shadow,
	.wx-fixed {
		z-index: 7; /* because colspans have z-index: 6 */
	}

	.wx-shadow.wx-rowspan,
	.wx-shadow.wx-colspan,
	.wx-fixed.wx-rowspan,
	.wx-fixed.wx-colspan {
		z-index: 8; /* because fixed columns have z-index: 7 */
	}

	.wx-grip {
		box-sizing: border-box;
		position: absolute;
		top: 0;
		bottom: 0;
		right: -4px;
		width: 9px;
		background-color: transparent;
		opacity: 0;
		cursor: ew-resize;
		z-index: 5;
	}
	.wx-grip div {
		margin-left: 5px;
		width: 1px;
		height: 100%;
		background-color: var(--wx-color-primary);
	}
	.wx-cell:last-child .wx-grip {
		width: 5px;
		right: 0;
	}
	.wx-cell:last-child .wx-grip div {
		margin-left: 4px;
	}

	.wx-grip::before,
	.wx-cell:not(:last-child) .wx-grip::after {
		content: "";
		position: absolute;
		top: 0;
		bottom: 0;
		width: 0;
		height: 0;
		margin: auto;
	}

	.wx-grip::before {
		border: 3px dashed transparent;
		border-right: 3px solid var(--wx-color-primary);
		right: 7px;
	}
	.wx-cell:last-child .wx-grip::before {
		right: 3px;
	}

	.wx-cell:not(:last-child) .wx-grip::after {
		border: 3px dashed transparent;
		border-left: 3px solid var(--wx-color-primary);
		left: 9px;
	}

	.wx-cell:has(.wx-grip:hover:not(:active)) {
		z-index: 9;
	}

	.wx-grip:hover {
		opacity: 1;
	}

	.wx-sort {
		height: 100%;
		margin-left: auto;
		display: flex;
		align-items: center;
	}

	.wx-sort + .wx-action {
		margin-left: 4px;
	}

	.wx-action {
		height: 100%;
		margin-left: auto;
		display: flex;
		align-items: center;
		cursor: pointer;
	}

	.wx-order {
		width: 16px;
		height: 16px;
		line-height: 16px;
		border-radius: 50%;
		font-size: 12px;
		text-align: center;
		color: #fff;
		background-color: #3498ff;
	}

	.wx-collapse:focus {
		outline: none;
	}
	.wx-collapse:focus i,
	.wx-collapse:hover i {
		color: var(--wx-color-primary);
	}

	.wx-rowspan,
	.wx-colspan {
		z-index: 6; /* because resize grips have z-index: 5 */
	}

	.wx-collapse,
	.wx-collapsed {
		cursor: pointer;
		z-index: 1;
	}
	.wx-collapsed {
		position: relative;
		overflow: hidden;
	}
	/* keep the rotated label inside this cell, so it cannot cover the header above or the footer */
	.wx-collapsed.wx-vertical .wx-text {
		position: absolute;
		top: 50%;
		left: 50%;
		width: max-content;
		height: auto;
		max-height: calc(100% - 16px);
		transform: translate(-50%, -100%) rotate(-180deg);
	}
	.wx-collapse i {
		margin-right: 4px;
	}

	:global(.wx-h-row:not(:last-child)) .wx-cell:not(.wx-rowspan) {
		border-bottom: var(--wx-table-header-cell-border);
	}
</style>
