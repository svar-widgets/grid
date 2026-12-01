<script lang="ts">
	import { Checkbox } from "@svar-ui/svelte-core";
	import type { IHeaderCellProps } from "@svar-ui/svelte-grid";
	import { filteredRows, setSelected } from "./tree";

	let { api }: IHeaderCellProps = $props();

	// svelte-ignore state_referenced_locally
	const { selectedRows, data, _filterIds } = api.getReactiveState();

	const checked = $derived.by(() => {
		const rows = filteredRows($data!, $_filterIds);
		const selected = new Set($selectedRows);
		return rows.length > 0 && rows.every(r => selected.has(r.id));
	});

	function onchange({ value }: { value: boolean }) {
		const { data, _filterIds } = api.getState();
		filteredRows(data, _filterIds).forEach(row =>
			setSelected(api, row.id, value)
		);
	}
</script>

<div class="select-all" title="Select all">
	<Checkbox value={checked} {onchange} />
</div>

<style>
	.select-all {
		display: flex;
		align-items: center;
		height: 100%;
	}
</style>
