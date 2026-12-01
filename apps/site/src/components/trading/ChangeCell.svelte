<script lang="ts">
	import type { ICellProps } from "@svar-ui/svelte-grid";

	let { row }: ICellProps = $props();

	const change = $derived(row.change as number);
</script>

<span class="change" class:up={change > 0} class:down={change < 0}>
	{change > 0 ? "▲" : change < 0 ? "▼" : ""}
	{Math.abs(change).toFixed(2)}%
</span>

<style>
	.change {
		font-variant-numeric: tabular-nums;
	}
	.up {
		color: var(--wx-color-success);
	}
	.down {
		color: var(--wx-color-danger);
	}
</style>
