<script lang="ts">
	import type { IHeaderCellProps } from "@svar-ui/svelte-grid";
	import { filteredRows, isLeaf } from "./tree";

	let { api, cell }: IHeaderCellProps = $props();

	// svelte-ignore state_referenced_locally
	const { data, selectedRows, _filterIds } = api.getReactiveState();

	const noun = $derived(cell.text || "rows");
	const all = $derived(filteredRows($data!).filter(isLeaf));
	const shown = $derived(filteredRows($data!, $_filterIds).filter(isLeaf));
	const selected = $derived.by(() => {
		const ids = new Set($selectedRows);
		return all.filter(r => ids.has(r.id)).length;
	});
</script>

<div class="count">
	{#if shown.length === all.length}
		{all.length} {noun}
	{:else}
		{shown.length} of {all.length} {noun}
	{/if}
	{#if selected}
		<span class="selected">· {selected} selected</span>
	{/if}
</div>

<style>
	.count {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.selected {
		color: var(--wx-color-primary);
	}
</style>
