<script lang="ts">
	import type { IHeaderCellProps } from "@svar-ui/svelte-grid";
	import { formatMoney } from "../../data/format";
	import { filteredRows, isLeaf } from "../shared/tree";

	let { api }: IHeaderCellProps = $props();

	// svelte-ignore state_referenced_locally
	const { data, _filterIds } = api.getReactiveState();

	const total = $derived(
		filteredRows($data!, $_filterIds)
			.filter(isLeaf)
			.reduce((sum, row) => sum + (Number(row.cost) || 0), 0)
	);
</script>

<div class="budget">
	Total Budget: <strong>{formatMoney(total)}</strong>
</div>

<style>
	.budget {
		width: 100%;
		text-align: right;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
</style>
