<script lang="ts">
	import { Checkbox } from "@svar-ui/svelte-core";
	import type { ICellProps } from "@svar-ui/svelte-grid";
	import { selectBranch } from "./tree";

	let { row, api }: ICellProps = $props();

	// svelte-ignore state_referenced_locally
	const { selectedRows } = api.getReactiveState();

	function onchange({ value }: { value: boolean }) {
		selectBranch(api, row, value);
	}
</script>

<div class="select-cell" data-action="ignore-click">
	<Checkbox value={$selectedRows!.includes(row.id)} {onchange} />
</div>

<style>
	.select-cell {
		display: flex;
		align-items: center;
		height: 100%;
	}
</style>
