<script lang="ts">
	import {
		Grid,
		type IApi,
		type IColumn,
		type IColumnConfig,
	} from "@svar-ui/svelte-grid";
	import {
		getQuotes,
		updateQuote,
		randomIndexes,
		type IQuote,
	} from "../data/trading";
	import { formatCompact } from "../data/format";
	import SymbolCell from "../components/trading/SymbolCell.svelte";
	import PriceCell from "../components/trading/PriceCell.svelte";
	import ChangeCell from "../components/trading/ChangeCell.svelte";
	import TicksCell from "../components/trading/TicksCell.svelte";
	import RangeCell from "../components/trading/RangeCell.svelte";

	type Props = {
		active?: boolean;
	};

	let { active = true }: Props = $props();

	const data = getQuotes();

	const rowHeight = 48;
	let api = $state<IApi>();

	const columns: IColumnConfig[] = [
		{
			id: "symbol",
			header: "Symbol",
			width: 220,
			flexgrow: 2,
			cell: SymbolCell,
		},
		{
			id: "price",
			header: "Price",
			width: 120,
			flexgrow: 1,
			cell: PriceCell,
		},
		{
			id: "change",
			header: "Change",
			width: 120,
			flexgrow: 1,
			cell: ChangeCell,
		},
		{ id: "history", header: "Recent prices", width: 200, cell: TicksCell },
		{
			id: "range",
			header: "Day range",
			width: 200,
			flexgrow: 1,
			cell: RangeCell,
		},
		{
			id: "volume",
			header: "Volume",
			width: 120,
			flexgrow: 1,
			template: v => formatCompact(v),
		},
		{
			id: "cap",
			header: "Market cap",
			width: 140,
			flexgrow: 1,
			template: v => "$" + formatCompact(v),
		},
	];

	columns.forEach(c => {
		c.resize = true;
		if (c.id !== "history" && c.id !== "range") c.sort = true;
	});

	const rightAligned = ["price", "change", "volume", "cap"];
	function columnStyle(col: IColumn) {
		return rightAligned.includes(col.id as string) ? "right" : "";
	}

	function tick() {
		const rows = api!.getState().data as IQuote[];
		const count = 3 + Math.floor(Math.random() * 4);
		randomIndexes(count, rows.length).forEach(i => {
			const quote = rows[i];
			api!.exec("update-row", { id: quote.id, row: updateQuote(quote) });
		});
		resort();
	}

	function resort() {
		const marks = api!.getState().sortMarks;
		Object.keys(marks)
			.sort((a, b) => (marks[a].index ?? 0) - (marks[b].index ?? 0))
			.forEach((key, i) =>
				api!.exec("sort-rows", {
					key,
					order: marks[key].order,
					add: i ? i : false,
				})
			);
	}

	$effect(() => {
		if (!active || !api) return;
		const timer = setInterval(tick, 1000);
		return () => clearInterval(timer);
	});
</script>

<div class="demo-grid centered" style="--row-height:{rowHeight}px">
	<Grid
		bind:this={api}
		{data}
		{columns}
		{columnStyle}
		sizes={{ rowHeight, headerHeight: 40 }}
	/>
</div>
