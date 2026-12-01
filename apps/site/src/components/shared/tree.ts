import type { ICellProps, IColumnConfig, IRow } from "@svar-ui/svelte-grid";

type TApi = ICellProps["api"];
type TID = IRow["id"];

export function filteredRows(data: IRow[], filterIds?: TID[] | null) {
	const ids = filterIds ? new Set(filterIds) : null;
	const out: IRow[] = [];
	const walk = (rows: IRow[]) =>
		rows.forEach(row => {
			if (!ids || ids.has(row.id)) out.push(row);
			if (row.data?.length) walk(row.data);
		});
	walk(data);
	return out;
}

export const isLeaf = (row: IRow) => !row.data?.length;

export function setSelected(api: TApi, id: TID, value: boolean) {
	const selected = (api.getState().selectedRows ?? []).includes(id);
	if (selected !== value)
		api.exec("select-row", { id, mode: value, toggle: true });
}

export function selectBranch(api: TApi, row: IRow, value: boolean) {
	const { _filterIds } = api.getState();
	filteredRows([row], _filterIds).forEach(r => setSelected(api, r.id, value));

	const ids = _filterIds ? new Set(_filterIds) : null;
	let parentId = row.$parent;
	while (parentId) {
		const parent = api.getRow(parentId);
		const selectedRows = api.getState().selectedRows ?? [];
		const all = (parent.data as IRow[])
			.filter(r => !ids || ids.has(r.id))
			.every(r => selectedRows.includes(r.id));
		setSelected(api, parent.id, all);
		parentId = parent.$parent;
	}
}

type TFilterHandler = (value: any, filter: any) => boolean;

const handlers: Record<string, TFilterHandler> = {
	text: (v, f) =>
		!f ||
		String(v ?? "")
			.toLowerCase()
			.includes(String(f).toLowerCase()),
	richselect: (v, f) => f === undefined || f === null || f === "" || v == f,
	multiselect: (v, f) =>
		!f?.length ||
		(Array.isArray(v) ? v.some(x => f.includes(x)) : f.includes(v)),
};

function filterType(column: IColumnConfig) {
	const cells = Array.isArray(column.header)
		? column.header
		: [column.header];
	for (const cell of cells) {
		if (cell && typeof cell === "object" && cell.filter)
			return typeof cell.filter === "string"
				? cell.filter
				: cell.filter.type;
	}
}

export function treeFilter(
	data: IRow[],
	values: Record<string, any>,
	columns: IColumnConfig[]
) {
	const checks = Object.entries(values).map(([key, value]) => {
		const column = columns.find(c => c.id == key);
		const handler = column && handlers[filterType(column) || ""];
		return (row: IRow) => !handler || handler(row[key], value);
	});
	const match = (row: IRow) => checks.every(check => check(row));

	const visible = new Set<TID>();
	const walk = (rows: IRow[], groupMatched: boolean) => {
		let any = false;
		rows.forEach(row => {
			const self = groupMatched || match(row);
			const kids = row.data?.length ? walk(row.data, self) : false;
			if (self || kids) {
				visible.add(row.id);
				any = true;
			}
		});
		return any;
	};
	walk(data, false);

	return (row: IRow) => visible.has(row.id);
}
