<script lang="ts">
	import {
		Grid,
		registerInlineEditor,
		type IApi,
		type IColumn,
		type IColumnConfig,
		type IColumnEditorConfig,
		type IRow,
	} from "@svar-ui/svelte-grid";
	import {
		getTasks,
		summarize,
		summaryFields,
		projects,
		priorities,
		assignees,
		type ITask,
	} from "../data/tasks";
	import { formatDate, formatMoney, isPast, toNumber } from "../data/format";
	import SelectCell from "../components/shared/SelectCell.svelte";
	import SelectAllCell from "../components/shared/SelectAllCell.svelte";
	import TagCell from "../components/shared/TagCell.svelte";
	import TagOption from "../components/shared/TagOption.svelte";
	import PeopleCell from "../components/shared/PeopleCell.svelte";
	import PeopleOption from "../components/shared/PeopleOption.svelte";
	import CountFooterCell from "../components/shared/CountFooterCell.svelte";
	import ProgressCell from "../components/tasks/ProgressCell.svelte";
	import BudgetFooterCell from "../components/tasks/BudgetFooterCell.svelte";
	import SliderEditor from "../components/tasks/SliderEditor.svelte";
	import { treeFilter } from "../components/shared/tree";

	const data = getTasks();

	registerInlineEditor("slider", SliderEditor);

	const rowHeight = 48;

	const leafEditor = (editor: IColumnEditorConfig) => (row?: IRow) =>
		row?.data?.length ? null : editor;

	const columns: IColumnConfig[] = [
		{
			id: "select",
			width: 44,
			cell: SelectCell,
			header: [{ cell: SelectAllCell, rowspan: 2 }],
			footer: [{ cell: CountFooterCell, text: "tasks", colspan: 3 }],
		},
		{
			id: "task",
			header: [
				"Task",
				{ filter: { type: "text", config: { clear: true } } },
			],
			flexgrow: 1,
			width: 280,
			treetoggle: true,
			editor: "text",
		},
		{
			id: "project",
			header: ["Project", { filter: "richselect" }],
			width: 150,
			options: projects,
			cell: TagCell,
			editor: { type: "richselect", config: { cell: TagOption } },
		},
		{
			id: "priority",
			header: ["Priority", { filter: "richselect" }],
			width: 120,
			options: priorities,
			cell: TagCell,
			editor: { type: "richselect", config: { cell: TagOption } },
		},
		{
			id: "progress",
			header: [{ text: "Progress", rowspan: 2 }],
			width: 150,
			cell: ProgressCell,
			editor: leafEditor({ type: "slider", config: { step: 5 } }),
			setter: (row, value) => {
				row.progress = toNumber(value, 0, 100);
			},
		},
		{
			id: "assignees",
			header: ["Assignees", { filter: "multiselect" }],
			width: 200,
			options: assignees,
			cell: PeopleCell,
			editor: leafEditor({
				type: "multiselect",
				config: { cell: PeopleOption },
			}),
		},
		{
			id: "due",
			header: [{ text: "Due date", rowspan: 2 }],
			width: 130,
			template: v => formatDate(v),
			editor: leafEditor({ type: "datepicker" }),
		},
		{
			id: "cost",
			header: [{ text: "Est. cost", rowspan: 2 }],
			footer: [{ cell: BudgetFooterCell }],
			width: 200,
			template: v => formatMoney(v),
			editor: leafEditor({ type: "text", config: { type: "number" } }),
			setter: (row, value) => {
				row.cost = toNumber(value);
			},
		},
	];

	columns.forEach(c => {
		c.resize = true;
		if (c.id !== "select") c.sort = true;
	});

	function init(api: IApi) {
		api.intercept("filter-rows", ev => {
			if (!Object.keys(ev).length || ev.filter) return;
			const { data, filterValues } = api.getState();
			const values = { ...filterValues };
			if (ev.key !== undefined) values[ev.key] = ev.value;
			ev.filter = treeFilter(data, values, columns);
		});

		api.on("update-cell", ({ id, column, value }) => {
			const row = api.getRow(id);
			if (column === "project")
				row.data?.forEach((t: IRow) => {
					if (t.project !== value)
						api.exec("update-cell", { id: t.id, column, value });
				});
			const parent = row.$parent as number;
			if (parent && summaryFields.includes(column as any))
				updateGroup(api, parent);
		});
	}

	function updateGroup(api: IApi, id: number) {
		const group = api.getRow(id);
		const sums = summarize(group.data as ITask[]);
		summaryFields.forEach(field => {
			const value = sums[field];
			if (String(value) !== String(group[field]))
				api.exec("update-cell", { id, column: field, value });
		});
	}

	function cellStyle(row: IRow, col: IColumn) {
		if (col.id === "task" && row.data?.length) return "group";
		if (col.id === "due" && row.progress < 100 && isPast(row.due))
			return "overdue";
		return "";
	}

	function columnStyle(col: IColumn) {
		return col.id === "cost" ? "right" : "";
	}
</script>

<div class="demo-grid centered" style="--row-height:{rowHeight}px">
	<Grid
		{init}
		{data}
		{columns}
		{cellStyle}
		{columnStyle}
		select={false}
		tree={true}
		footer={true}
		sizes={{ rowHeight, headerHeight: 40, footerHeight: 44 }}
	/>
</div>

<style>
	.demo-grid :global(.wx-cell.group) {
		font-weight: 500;
	}
	.demo-grid :global(.wx-cell.overdue) {
		color: var(--wx-color-danger);
	}
</style>
