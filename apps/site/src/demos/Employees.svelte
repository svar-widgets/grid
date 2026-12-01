<script lang="ts">
	import { Grid, type IColumn, type IColumnConfig } from "@svar-ui/svelte-grid";
	import { getEmployees, countries, roles } from "../data/employees";
	import { formatDate, formatMoney, toNumber } from "../data/format";
	import SelectCell from "../components/shared/SelectCell.svelte";
	import SelectAllCell from "../components/shared/SelectAllCell.svelte";
	import TagCell from "../components/shared/TagCell.svelte";
	import TagOption from "../components/shared/TagOption.svelte";
	import CountFooterCell from "../components/shared/CountFooterCell.svelte";
	import PersonCell from "../components/employees/PersonCell.svelte";
	import CountryCell from "../components/employees/CountryCell.svelte";
	import CountryOption from "../components/employees/CountryOption.svelte";
	import RatingCell from "../components/employees/RatingCell.svelte";

	const data = getEmployees();

	const rowHeight = 56;

	const columns: IColumnConfig[] = [
		{
			id: "select",
			width: 44,
			cell: SelectCell,
			header: [{ cell: SelectAllCell, rowspan: 2 }],
			footer: [{ cell: CountFooterCell, text: "employees", colspan: 3 }],
		},
		{
			id: "name",
			header: [
				"Employee",
				{ filter: { type: "text", config: { clear: true } } },
			],
			width: 260,
			cell: PersonCell,
		},
		{
			id: "country",
			header: ["Country", { filter: "richselect" }],
			width: 170,
			options: countries,
			cell: CountryCell,
			editor: { type: "richselect", config: { cell: CountryOption } },
		},
		{
			id: "roles",
			header: ["Roles", { filter: "multiselect" }],
			width: 210,
			options: roles,
			cell: TagCell,
			editor: { type: "multiselect", config: { cell: TagOption } },
		},
		{
			id: "rating",
			header: [{ text: "Rating", rowspan: 2 }],
			width: 130,
			cell: RatingCell,
		},
		{
			id: "salary",
			header: [{ text: "Salary", rowspan: 2 }],
			width: 120,
			template: v => formatMoney(v),
			editor: { type: "text", config: { type: "number" } },
			setter: (row, value) => {
				row.salary = toNumber(value);
			},
		},
		{
			id: "review",
			header: [{ text: "Review date", rowspan: 2 }],
			width: 130,
			template: v => formatDate(v),
			editor: "datepicker",
		},
		{
			id: "notes",
			header: [{ text: "Notes", rowspan: 2 }],
			width: 220,
			flexgrow: 1,
			editor: "text",
		},
	];

	columns.forEach(c => {
		c.resize = true;
		if (c.id !== "select") c.sort = true;
	});

	function columnStyle(col: IColumn) {
		return col.id === "salary" ? "right" : "";
	}
</script>

<div class="demo-grid centered" style="--row-height:{rowHeight}px">
	<Grid
		{data}
		{columns}
		{columnStyle}
		select={false}
		footer={true}
		sizes={{ rowHeight, headerHeight: 40, footerHeight: 44 }}
	/>
</div>
