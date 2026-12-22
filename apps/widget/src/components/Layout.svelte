<script lang="ts">
	import { getContext, tick, onMount, untrack, type Component } from "svelte";
	import type { IPublicWritable, TID } from "@svar-ui/lib-state";
	import type { IRow, ISplitConfig, TColumnType } from "@svar-ui/grid-store";
	import { onresize } from "../helpers/actions/onresize.js";
	import {
		reorder as drag,
		getOffset,
		type IDragContext,
		type TPointer,
	} from "../helpers/actions/reorder.js";
	import {
		resetAutoScroll,
		tryAutoScroll,
		type IDragScrollConfig,
	} from "../helpers/actions/dragscroll.js";
	import {
		resize as resizeRowAction,
		type TResizeDelta,
	} from "../helpers/actions/resize.js";
	import type {
		IInnerApi,
		TCellStyle,
		TColumnStyle,
		TLayoutColumn,
		TRowStyle,
	} from "../types.js";
	import {
		clickOutside,
		delegateClick,
		locate,
		setID,
		locateID,
		getID,
	} from "@svar-ui/lib-dom";

	import { hotkeys, defaultHotkeys } from "@svar-ui/grid-store";
	import { scrollTo } from "@svar-ui/grid-store";

	import Cell from "./Cell.svelte";
	import HeaderFooter from "./HeaderFooter.svelte";
	import Overlay from "./Overlay.svelte";
	import Editor from "./inlineEditors/Editor.svelte";
	import Print from "./print/Print.svelte";

	type Props = {
		header: boolean;
		footer: boolean;
		overlay: string | Component<any> | null;
		multiselect: boolean;
		onreorder?: (ev: { event: TPointer; context: IDragContext }) => void;
		draggableRows: boolean | ((row: IRow) => boolean);
		rowStyle: TRowStyle | null;
		columnStyle: TColumnStyle | null;
		cellStyle: TCellStyle | null;
		autoRowHeight: boolean;
		resize: (rect: { width: number; height: number }) => void;
		clientWidth: number;
		clientHeight: number;
		responsiveLevel: number | null;
		hotkeys:
			| false
			| { [key: string]: ((e: KeyboardEvent) => void) | boolean }
			| null;
		resizeRow: boolean;
	};

	let {
		header,
		footer,
		overlay,
		multiselect,
		onreorder,
		draggableRows,
		rowStyle,
		columnStyle,
		cellStyle,
		autoRowHeight,
		resize,
		clientWidth,
		clientHeight,
		responsiveLevel,
		hotkeys: hotkeysConfig,
		resizeRow,
	}: Props = $props();

	const api = getContext<IInnerApi>("grid-store");

	// the store sets these on init, so they are never undefined here
	type TReactiveState = ReturnType<IInnerApi["getReactiveState"]> & {
		split: IPublicWritable<ISplitConfig>;
		scrollLeft: IPublicWritable<number>;
		scrollTop: IPublicWritable<number>;
		selectedRows: IPublicWritable<TID[]>;
	};

	const {
		dynamic,
		_columns,
		flatData: data,
		split,
		_sizes,
		selectedRows,
		select,
		editor,
		scroll,
		scrollLeft,
		scrollTop,
		tree,
		focusCell,
		_print,
		undo,
		reorder,
		_rowHeightFromData,
	} = api.getReactiveState() as TReactiveState;

	// will be calculated once, after rendering
	let SCROLLSIZE = $state(0);
	onMount(() => (SCROLLSIZE = getScrollSize()));

	let bodyClientHeight = $state(0);
	const hasAny = $derived.by(() => {
		return $_columns.some(col => !col.hidden && col.flexgrow);
	});

	const defaultRowHeight = $derived($_sizes.rowHeight!);
	let tableNode!: HTMLElement;

	// draggableRows: boolean for all rows, or a (row) => boolean predicate
	const isRowDraggable = (row: IRow) =>
		typeof draggableRows === "function"
			? draggableRows(row)
			: draggableRows;

	// reorder
	let dragItem = $state<TID | null>(null),
		dragNode = $state<HTMLElement | null>(null);

	let rowHeights: number[] = [];
	let renderedHeight = $state(0);
	let renderEnd = $state(0);

	const fullWidth = $derived(
		$_columns.reduce((acc, col) => {
			if (!col.hidden) {
				acc += col.width!;
			}
			return acc;
		}, 0)
	);
	// $inspect(fullWidth, "fullWidth");

	// mark split left columns
	const leftColumns = $derived.by(() => {
		let columns: TLayoutColumn[] = [];
		let width = 0;

		if ($split.left) {
			columns = $_columns
				.slice(0, $split.left)
				.filter(c => !c.hidden)
				.map(a => ({ ...a }));
			columns.forEach(a => {
				a.fixed = { left: 1, leftSize: $split.left };
				a.left = width;
				width += a.width!;
			});
			if (columns.length) columns[columns.length - 1].fixed.left = -1;
		}

		return { columns, width };
	});

	// mark split right columns
	const rightColumns = $derived.by(() => {
		let columns: TLayoutColumn[] = [];
		let width = 0;

		if ($split.right) {
			columns = $_columns
				.slice($split.right * -1)
				.filter(c => !c.hidden)
				.map(a => ({ ...a }));
			for (let i = columns.length - 1; i >= 0; i--) {
				const col = columns[i];
				col.fixed = { right: 1 };
				col.right = width;
				width += col.width!;
			}
			if (columns.length) columns[0].fixed = { right: -1 };
		}

		return { columns, width };
	});
	// $inspect(leftColumns, "leftColumns");

	const centerColumns = $derived.by(() => {
		const center = $_columns
			.slice($split.left, $_columns.length - ($split.right ?? 0))
			.filter(c => !c.hidden) as TLayoutColumn[];
		center.forEach(a => {
			a.fixed = 0;
		});
		return center;
	});

	const EXTRACOLUMNS = 1;
	const renderColumns = $derived.by(() => {
		let data: TLayoutColumn[],
			header: TLayoutColumn[],
			footer: TLayoutColumn[];

		// get visible columns
		const left = $scrollLeft;
		const right = $scrollLeft + clientWidth;

		let start = 0;
		let end = 0;
		let sum = 0;

		let d = 0;
		centerColumns.forEach((col, index) => {
			if (left > sum) {
				start = index;
				d = sum;
			}
			sum = sum + col.width!;

			if (right > sum) end = index + EXTRACOLUMNS;
		});

		// header and footer cells correction depending on colSpans
		const rightSpanDelta: Record<TColumnType, number> = {
			header: 0,
			footer: 0,
		};
		for (let i = end; i >= start; i--) {
			(["header", "footer"] as const).forEach(key => {
				if (centerColumns[i])
					centerColumns[i][key]!.forEach(hCell => {
						const colspan = hCell.colspan;
						if (colspan && colspan > 1) {
							const diff = colspan - (end - i + 1);
							if (diff > 0) {
								rightSpanDelta[key] = Math.max(
									rightSpanDelta[key],
									diff
								);
							}
						}
					});
			});
		}

		// include visible header/footer spans
		const headerPos = getHeaderPosition(start, d, "header");
		const footerPos = getHeaderPosition(start, d, "footer");

		const dh = headerPos.delta;
		const csH = headerPos.index;

		const df = footerPos.delta;
		const csF = footerPos.index;

		const renderAll = hasAny && fullWidth > clientWidth;
		if (renderAll) {
			data =
				header =
				footer =
					[
						...leftColumns.columns,
						...centerColumns,
						...rightColumns.columns,
					];
		} else {
			data = [
				...leftColumns.columns,
				...centerColumns.slice(start, end + 1),
				...rightColumns.columns,
			];
			header = [
				...leftColumns.columns,
				...centerColumns.slice(csH, end + rightSpanDelta.header + 1),
				...rightColumns.columns,
			];
			footer = [
				...leftColumns.columns,
				...centerColumns.slice(csF, end + rightSpanDelta.footer + 1),
				...rightColumns.columns,
			];
		}

		return renderAll
			? { data, header, footer, d: 0, df: 0, dh: 0 }
			: { data, header, footer, d, df, dh };
	});
	// $inspect(renderColumns, "renderColumns");

	const headerHeight = $derived(header ? $_sizes.headerHeight! : 0);
	const footerHeight = $derived(
		footer && $data.length ? $_sizes.footerHeight! : 0
	);

	const hasHScroll = $derived(
		clientWidth && clientHeight ? fullWidth >= clientWidth : false
	);

	const visibleRowsHeight = $derived(
		clientHeight -
			headerHeight -
			footerHeight -
			(hasHScroll ? SCROLLSIZE : 0)
	);

	const visibleRows = $derived(
		Math.ceil(visibleRowsHeight / defaultRowHeight) + 1
	);

	let hasVScroll = $state(false);

	function setVScroll() {
		hasVScroll =
			clientWidth && clientHeight
				? fullHeight + headerHeight + footerHeight >=
					clientHeight - (fullWidth >= clientWidth ? SCROLLSIZE : 0)
				: false;
	}

	$effect(() => {
		bodyClientHeight;
		untrack(() => requestAnimationFrame(setVScroll));
	});
	$effect(() => {
		clientHeight;
		untrack(setVScroll);
	});

	const contentWidth = $derived(
		hasAny && fullWidth <= clientWidth
			? clientWidth - (hasVScroll ? SCROLLSIZE : 0)
			: fullWidth
	);

	// set global width
	// if we have flexible columns
	// then ignore the fullWidth as it doesn't include flex columns and has no meaning in this context
	const globalWidth = $derived(
		hasAny && fullWidth <= clientWidth
			? clientWidth
			: contentWidth < clientWidth
				? fullWidth + (hasVScroll ? SCROLLSIZE : 0)
				: -1
	);
	// $inspect(globalWidth, "globalWidth");

	// a 1px border is one device pixel. Page zoom changes that width, and a full pixel covers the footer line.
	const devicePixel = $derived(
		typeof window === "undefined" ? 1 : 1 / (window.devicePixelRatio || 1)
	);

	// cap the collapsed header at the rows, or at the viewport when they overflow
	const bodyContentHeight = $derived(
		Math.min(
			bodyClientHeight + devicePixel,
			visibleRowsHeight - (footerHeight ? devicePixel : 0)
		)
	);

	// request data if necessary
	const EXTRAROWS = 2;
	const renderRows = $derived.by(() => {
		let start = 0,
			deltaTop = 0;
		if (autoRowHeight) {
			let st = $scrollTop;
			while (st > 0) {
				st -= rowHeights[start] || defaultRowHeight;
				start++;
			}

			// space to first rendered row
			deltaTop = $scrollTop - st;
			for (let i = Math.max(0, start - EXTRAROWS - 1); i < start; i++)
				deltaTop -= rowHeights[start - i] || defaultRowHeight;

			start = Math.max(0, start - EXTRAROWS);
		} else {
			if ($_rowHeightFromData) {
				let startInd = 0;
				let topHeight = 0;
				for (let i = 0; i < $data.length; i++) {
					const height = $data[i].rowHeight || defaultRowHeight;
					if (topHeight + height > $scrollTop) {
						startInd = i;
						break;
					}
					topHeight += height;
				}
				start = Math.max(0, startInd - EXTRAROWS);

				for (let i = 0; i < start; i++) {
					deltaTop += $data[i].rowHeight || defaultRowHeight;
				}

				let visibleRowsCount = 0;
				let currentHeight = 0;
				for (let i = startInd + 1; i < $data.length; i++) {
					const height = $data[i].rowHeight || defaultRowHeight;
					visibleRowsCount++;
					if (currentHeight + height > visibleRowsHeight) {
						break;
					}
					currentHeight += height;
				}

				const end = Math.min(
					$dynamic ? $dynamic.rowCount! : $data.length,
					startInd + visibleRowsCount + EXTRAROWS
				);

				return { d: deltaTop, start, end };
			}

			start = Math.floor($scrollTop / defaultRowHeight);
			start = Math.max(0, start - EXTRAROWS);
			deltaTop = start * defaultRowHeight;
		}

		const end = Math.min(
			$dynamic ? $dynamic.rowCount! : $data.length,
			start + visibleRows + EXTRAROWS
		);

		return { d: deltaTop, start, end };
	});

	let lastCall: { start?: number; end?: number } = {};
	$effect(() => {
		if (
			$dynamic &&
			(lastCall.start !== renderRows.start ||
				lastCall.end !== renderRows.end)
		) {
			const { start, end } = renderRows;
			lastCall = { start, end };
			api.exec("request-data", { row: { start, end } });
		}
	});

	const dataRows = $derived.by(() => {
		if ($dynamic) return $data;
		else {
			return $data.slice(renderRows.start, renderRows.end);
		}
	});

	//get visible selection
	const visibleSelection = $derived(
		$selectedRows.filter(s => dataRows.some(r => r.id === s))
	);

	let renderStart = $derived(renderRows.start);

	const fullHeight = $derived.by(() => {
		const count = $dynamic ? $dynamic.rowCount! : $data.length;

		if (autoRowHeight) {
			return (
				renderedHeight +
				renderRows.d +
				(count - renderEnd) * defaultRowHeight
			);
		}
		if (!$_rowHeightFromData) {
			return count * defaultRowHeight;
		}

		let totalHeight = 0;
		for (let i = 0; i < count; i++)
			totalHeight += $data[i].rowHeight || defaultRowHeight;

		return totalHeight;
	});

	function onScroll(ev: Event) {
		const top = (ev.target as HTMLElement).scrollTop;
		const left = (ev.target as HTMLElement).scrollLeft;
		if (top !== $scrollTop || left !== $scrollLeft)
			api.exec("scroll-to", { top, left });
	}

	function inEditor(ev: MouseEvent) {
		const target = ev.target;
		return (
			target instanceof Element && !!target.closest(".wx-cell.wx-editor")
		);
	}

	function lockSelection(ev: MouseEvent) {
		// we prevent default on mousedown reaction to stop the unwanted text selection
		// in the same time we need to have focus-in, so trigger it manually
		//
		// in future, it will be optimal to block text selection directly, without affecting focus related event
		// mousedown inside an open editor must keep focus on its input
		if (inEditor(ev)) return;
		if (ev.shiftKey) ev.preventDefault();
		tableNode.focus();
	}

	function checkDraggable() {
		return !!$_columns.find(c => !!c.draggable);
	}

	let postDrag: ReturnType<typeof setTimeout> | number;
	let movementY: number | null;
	let dragFocus: { row: string; column: string } | null = null;

	const bodyClickHandlers = {
		dblclick: (id: TID, ev: MouseEvent) => {
			if (inEditor(ev)) return;
			const column = locateID(ev, "data-col-id");
			if (!column) return;
			api.exec("open-editor", { id, column });
		},
		click: (id: TID, ev: MouseEvent) => {
			if (postDrag || inEditor(ev)) return;
			const column = locateID(ev, "data-col-id");
			if ($focusCell?.row !== id || $focusCell?.column !== column)
				api.exec("focus-cell", {
					row: id,
					column,
					eventSource: "click",
				});

			if ($select === false) return;

			const toggle = multiselect && (ev.ctrlKey || ev.metaKey);
			const range = multiselect && ev.shiftKey;

			if (
				toggle ||
				$selectedRows.length > 1 ||
				!$selectedRows.includes(id)
			) {
				api.exec("select-row", { id, toggle, range });
			}
		},
		"toggle-row": (id: TID) => {
			const row = api.getRow(id);
			api.exec(row.open !== false ? "close-row" : "open-row", { id });
		},
		"ignore-click": () => {
			return false;
		},
	};

	const dragScrollConfig = $derived({
		top: headerHeight,
		bottom: footerHeight,
		left: leftColumns.width,
		xScroll: hasHScroll,
		yScroll: hasVScroll,
		sense:
			autoRowHeight && dragNode
				? dragNode.offsetHeight
				: Math.max($_sizes.rowHeight!, 40),
		node: (tableNode && tableNode.firstElementChild) as HTMLElement,
	});

	function startDrag(ev: TPointer, context: IDragContext) {
		const { container, sourceNode, from } = context;
		const hasDraggable = checkDraggable();

		if (hasDraggable && !sourceNode.getAttribute("draggable-data"))
			return false;

		dragItem = from;

		if ($tree && api.getRow(dragItem).open)
			api.exec("close-row", { id: dragItem, nested: true });

		// default to drag source (target may be shifted by this moment)
		const itemNode = locate(sourceNode);
		dragNode = itemNode.cloneNode(true) as HTMLElement;
		dragNode.classList.remove("wx-selected");
		dragNode
			.querySelectorAll("[tabindex]")
			.forEach((element: Element) =>
				element.setAttribute("tabindex", "-1")
			);
		container.appendChild(dragNode);

		const offsetX = $scrollLeft - renderColumns.d;
		const vScrollSize = hasVScroll ? SCROLLSIZE : 0;

		container.style.width =
			Math.min(
				clientWidth - vScrollSize,
				hasAny && fullWidth <= clientWidth
					? contentWidth
					: contentWidth - vScrollSize
			) +
			offsetX +
			"px";

		const itemPos = getOffset(itemNode);
		context.offset = {
			x: offsetX,
			y: -Math.round(itemPos.height / 2),
		};

		if (!movementY) movementY = ev.clientY;
	}

	function moveDrag(ev: TPointer, context: IDragContext) {
		const { from } = context;
		const pos = context.pos;
		const box = getOffset(tableNode);

		pos.x = box.x;

		const min = dragScrollConfig.top;
		if (pos.y < min) pos.y = min;
		else {
			const max =
				box.height -
				(hasHScroll && SCROLLSIZE > 0
					? SCROLLSIZE
					: Math.round(dragScrollConfig.sense / 2)) -
				dragScrollConfig.bottom;
			if (pos.y > max) pos.y = max;
		}

		if (tableNode.contains(context.targetNode!)) {
			const targetRow = locate(context.targetNode!);
			const to = targetRow && getID(targetRow);

			if (to && to !== from) {
				context.to = to;

				const rowHeight = autoRowHeight
					? dragNode?.offsetHeight
					: $_sizes.rowHeight;

				if ($scrollTop === 0 || pos.y > min + rowHeight! - 1) {
					const targetRect = targetRow.getBoundingClientRect();
					const dragNodeOffset = getOffset(dragNode!);

					const dragNodePos = dragNodeOffset.y;
					const targetNodePos = targetRect.y;

					const dir = dragNodePos > targetNodePos ? -1 : 1;
					const initialMode = dir === 1 ? "after" : "before";
					const flat = api.getState().flatData;
					const diff = Math.abs(
						flat.findIndex(r => r.id === from) -
							flat.findIndex(r => r.id === to)
					);

					const mode =
						diff !== 1
							? initialMode === "before"
								? "after"
								: "before"
							: initialMode;

					if (diff === 1) {
						// prevent moving items near borders
						if (dir === -1 && ev.clientY > movementY!) return;
						if (dir === 1 && ev.clientY < movementY!) return;
					}

					movementY = ev.clientY;

					const active = document.activeElement as HTMLElement | null;
					if (
						!dragFocus &&
						active?.dataset.rowId &&
						tableNode.contains(active)
					) {
						dragFocus = {
							row: active.dataset.rowId,
							column: active.dataset.colId!,
						};
					}

					api.exec("move-item", {
						id: from,
						target: to,
						mode,
						inProgress: true,
					});
				}
			}

			onreorder?.({ event: ev, context });
		}

		tryAutoScroll(ev, box, context, dragScrollConfig as IDragScrollConfig);
	}

	function endDrag(_ev: Event, context: IDragContext) {
		const { from, to } = context;

		api.exec("move-item", {
			id: from,
			target: to,
			inProgress: false,
		});

		// block potential clicks after mouseup
		postDrag = setTimeout(() => {
			postDrag = 0;
		}, 1);

		dragItem = dragNode = movementY = null;
		resetAutoScroll(context);

		const focus = dragFocus;
		dragFocus = null;
		if (focus) {
			tick().then(() => {
				if (tableNode.contains(document.activeElement)) return;
				const s = `.wx-cell[data-row-id="${focus.row}"][data-col-id="${focus.column}"]`;
				tableNode.querySelector<HTMLElement>(s)?.focus();
			});
		}
	}

	// for header and footer (e.g. type): include visible spans
	function getHeaderPosition(
		start: number,
		deltaLeft: number,
		type: TColumnType
	) {
		let delta = deltaLeft;
		let index = start;

		if (centerColumns.length) {
			let spanStartInd = centerColumns.length; // max value to compare with
			// find min index of the column which colspan is visible
			for (let i = start; i >= 0; i--) {
				const colHeader = centerColumns[i][type]!;
				colHeader.forEach(h => {
					if (
						h.colspan! > 1 &&
						i > start - h.colspan! &&
						i < spanStartInd
					) {
						spanStartInd = i;
					}
				});
			}

			if (spanStartInd !== centerColumns.length && spanStartInd < start) {
				for (let i = spanStartInd; i < start; i++) {
					delta -= centerColumns[i].width!;
				}
				index = spanStartInd;
			}
		}

		return { index, delta };
	}

	function getScrollSize() {
		const div = document.createElement("div");
		div.style.cssText =
			"position:absolute;left:-1000px;width:100px;padding:0px;margin:0px;min-height:100px;overflow-y:scroll;";
		document.body.appendChild(div);
		const width = div.offsetWidth - div.clientWidth;
		document.body.removeChild(div);
		return width;
	}

	// with at least one flexible column, size the box to 100% to match the container
	const style = $derived(
		hasAny && fullWidth <= clientWidth
			? "width:100%;"
			: globalWidth > 0
				? `width:${globalWidth}px;`
				: ""
	);

	let dataEl!: HTMLElement;
	function adjustHeight() {
		// make sure the UI is updated before syncing the state
		tick().then(() => {
			let rh = 0;
			let re = renderStart;
			Array.from(dataEl.children).forEach((row, i) => {
				rowHeights[renderStart + i] = (row as HTMLElement).offsetHeight;
				rh += (row as HTMLElement).offsetHeight;
				re++;
			});

			renderedHeight = rh;
			renderEnd = re;
		});
	}

	$effect(() => {
		if (dataRows && autoRowHeight) adjustHeight();
	});

	$effect(() => {
		renderColumns;
		dataRows;
		untrack(() => {
			if ($focusCell) {
				const rowExists = dataRows.some(
					row => row.id === $focusCell.row
				);
				const cellExists =
					rowExists &&
					renderColumns.data.some(
						col => col.id === $focusCell.column && !col.collapsed
					);
				if (!cellExists) {
					api.exec("focus-cell", { eventSource: "destroy" });
				}
			}
		});
	});

	/* focus is a focusable cell which either belongs to visible selection 
	   or is the first visible cell in grid, which maybe scrolled up due to EXTRAROWS 
	   If select is false, focusCell can be outside selection*/
	let focus = $state<{ row: TID; column: TID } | null>();

	$effect(() => {
		if (
			$focusCell &&
			(!$select ||
				!visibleSelection.length ||
				visibleSelection.includes($focusCell.row))
		)
			focus = { ...$focusCell };
		else if (dataRows.length && renderColumns.data.length) {
			if (
				!focus ||
				(visibleSelection.length &&
					!visibleSelection.includes(focus.row)) ||
				dataRows.findIndex(r => r.id === focus!.row) === -1 ||
				renderColumns.data.findIndex(
					c => c.id === focus!.column && !c.collapsed
				) === -1
			) {
				const row = visibleSelection[0] || dataRows[0].id;
				const cind = renderColumns.data.findIndex(c => !c.collapsed);
				if (cind !== -1)
					focus = { row, column: renderColumns.data[cind].id! };
				else focus = null;
			}
		} else focus = null;
	});

	const viewportWidth = $derived(
		(globalWidth > 0 ? globalWidth : clientWidth) -
			(hasVScroll ? SCROLLSIZE : 0)
	);

	let rowResizeStart: number, rowResizeId: TID;
	function startResizeRow(node: HTMLElement) {
		const rowId = locateID(node);
		const row = api.getRow(rowId);

		rowResizeStart = row.rowHeight ?? defaultRowHeight;
		rowResizeId = row.id;
	}

	function moveResizeRow({ dy }: TResizeDelta) {
		handleResizeRow(dy, true);
	}

	function endResizeRow({ dy }: TResizeDelta) {
		handleResizeRow(dy, false);
	}

	function handleResizeRow(dy: number, inProgress: boolean) {
		api.exec("resize-row", {
			id: rowResizeId,
			height: Math.max(1, rowResizeStart + dy),
			inProgress,
		});
	}
</script>

<div
	class={`wx-grid ${responsiveLevel ? `wx-responsive-${responsiveLevel}` : ""}`}
	style="--header-height:{headerHeight}px; --footer-height:{footerHeight}px;--split-left-width:{leftColumns.width}px;
		--split-right-width:{rightColumns.width}px;"
>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<div
		bind:this={tableNode}
		class="wx-table-box"
		use:onresize={resize}
		use:drag={{
			start: startDrag,
			move: moveDrag,
			end: endDrag,
			getReorder: () => $reorder,
			getDraggableInfo: () => ({ hasDraggable: checkDraggable() }),
		}}
		use:hotkeys={{
			keys: hotkeysConfig !== false && {
				...defaultHotkeys,
				"ctrl+z": $undo!,
				"ctrl+y": $undo!,
				...hotkeysConfig,
			},
			exec: v => api.exec("hotkey", v),
		}}
		{style}
		role={$tree ? "treegrid" : "grid"}
		aria-colcount={renderColumns.data.length}
		aria-rowcount={dataRows.length}
		aria-multiselectable={$tree && multiselect ? true : undefined}
	>
		<div
			class="wx-scroll"
			style="overflow-x:{hasHScroll
				? 'scroll'
				: 'hidden'};overflow-y:{hasVScroll ? 'scroll' : 'hidden'};"
			onscroll={onScroll}
			use:scrollTo={{
				scroll,
				scrollLeft,
				scrollTop,
				getWidth: () => clientWidth - (hasVScroll ? SCROLLSIZE : 0),
				getHeight: () => visibleRowsHeight,
				getScrollMargin: () => leftColumns.width + rightColumns.width,
			}}
		>
			{#if header}
				<div class="wx-header-wrapper">
					<HeaderFooter
						{contentWidth}
						{viewportWidth}
						deltaLeft={renderColumns.dh}
						columns={renderColumns.header}
						{columnStyle}
						bodyHeight={bodyContentHeight}
						leftColumnsWidth={leftColumns.width}
						rightColumnsWidth={rightColumns.width}
					/>
				</div>
			{/if}
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div
				class="wx-body"
				style="width:{contentWidth}px;height:{fullHeight}px;"
				onmousedown={ev => lockSelection(ev)}
				use:clickOutside={() =>
					$focusCell &&
					api.exec("focus-cell", { eventSource: "click" })}
				use:delegateClick={bodyClickHandlers}
				bind:clientHeight={bodyClientHeight}
			>
				{#if overlay}
					<Overlay {overlay} />
				{/if}
				<div
					bind:this={dataEl}
					class="wx-data"
					style="padding-top:{renderRows.d}px;padding-left:{renderColumns.d}px;"
				>
					{#each dataRows as row, rIndex (row.id)}
						{@const isSelected =
							$selectedRows.indexOf(row.id) !== -1}
						<div
							class:wx-autoheight={autoRowHeight}
							class={"wx-row" +
								(rowStyle ? " " + rowStyle(row) : "")}
							data-id={setID(row.id)}
							data-context-id={setID(row.id)}
							draggable={isRowDraggable(row) ? "true" : null}
							class:wx-selected={isSelected}
							class:wx-inactive={dragItem === row.id}
							style={`${autoRowHeight ? "min-height" : "height"}:${row.rowHeight || defaultRowHeight}px;`}
							role="row"
							aria-rowindex={rIndex}
							aria-expanded={row.open}
							aria-level={$tree ? row.$level + 1 : undefined}
							aria-selected={$tree ? isSelected : undefined}
							tabindex="-1"
						>
							{#each renderColumns.data as column (column.id)}
								{#if column.collapsed}
									<div class="wx-cell wx-collapsed"></div>
								{:else if $editor?.id === row.id && $editor!.column === column.id}
									<Editor {row} {column} />
								{:else}
									<Cell
										{row}
										{column}
										{columnStyle}
										{cellStyle}
										focusable={focus?.row === row.id &&
											focus?.column === column.id}
									/>
								{/if}
							{/each}
							{#if resizeRow}
								<div
									class="wx-grip"
									role="presentation"
									aria-label="Resize row"
									use:resizeRowAction={{
										down: startResizeRow,
										move: moveResizeRow,
										up: endResizeRow,
										target: "row",
									}}
								></div>
							{/if}
						</div>
					{/each}
				</div>
			</div>
			{#if footer && $data.length}
				<HeaderFooter
					type={"footer"}
					{contentWidth}
					deltaLeft={renderColumns.df}
					columns={renderColumns.footer}
					{columnStyle}
				/>
			{/if}
		</div>
	</div>
</div>
{#if $_print}
	<Print
		config={$_print}
		{rowStyle}
		{columnStyle}
		{cellStyle}
		{header}
		{footer}
		{reorder}
	/>
{/if}

<style>
	.wx-grid {
		height: 100%;
	}

	.wx-table-box {
		outline: none;
		position: relative;
		display: flex;
		flex-direction: column;
		height: 100%;
		border: var(--wx-table-cell-border);
		overflow: hidden;
		box-sizing: content-box;
	}

	.wx-header-wrapper {
		position: sticky;
		z-index: 3;
		top: 0px;
	}

	.wx-body {
		position: relative;
	}

	.wx-data {
		position: relative;
	}

	.wx-scroll {
		position: relative;
		flex: 1;
		scroll-padding-top: var(--header-height);
		scroll-padding-bottom: var(--footer-height);
	}

	.wx-row {
		display: flex;
		box-sizing: border-box;
		background-color: var(--wx-background);
		position: relative;
	}

	.wx-row:not(:last-child) {
		border-bottom: var(--wx-table-cell-border);
	}

	.wx-row.wx-autoheight :global(.wx-cell) {
		overflow: visible;
		text-overflow: initial;
		white-space: normal;
		word-break: break-all;
	}

	.wx-row.wx-autoheight {
		height: max-content;
	}

	.wx-selected {
		color: var(--wx-table-select-color);
		background-color: var(--wx-table-select-background);
	}

	.wx-selected :global(.wx-cell:first-child) {
		box-shadow: var(--wx-table-select-border);
	}

	.wx-inactive {
		color: var(--wx-table-drag-over-background);
		background-color: var(--wx-table-drag-over-background);
		--wx-table-select-border: none;
	}

	:global(.wx-drag-zone) {
		z-index: 10;
		position: absolute;
		pointer-events: none;
		overflow: hidden;
		box-shadow: var(--wx-table-drag-zone-shadow);
	}

	.wx-cell.wx-collapsed {
		width: 36px;
		border-right: var(--wx-table-cell-border);
	}

	.wx-grip {
		box-sizing: border-box;
		position: absolute;
		bottom: 0px;
		width: 100%;
		height: 4px;
		background-color: transparent;
		opacity: 0;
		cursor: ns-resize;
		z-index: 2;
	}

	.wx-grip:hover,
	.wx-grip:active {
		opacity: 0.7;
		border-bottom: 1px solid var(--wx-color-primary);
	}
</style>
