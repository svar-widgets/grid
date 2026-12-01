<script lang="ts">
	import type { ICellProps } from "@svar-ui/svelte-grid";

	let { row, column }: ICellProps = $props();

	const value = $derived(Number(row[column.id!]) || 0);
</script>

<div class="progress" class:done={value >= 100}>
	<div class="track"><div class="bar" style="width:{value}%"></div></div>
	<span class="value">{value}%</span>
</div>

<style>
	.progress {
		display: flex;
		align-items: center;
		gap: 8px;
		width: 100%;
		height: 100%;
	}
	.track {
		flex: 1;
		height: 6px;
		border-radius: 3px;
		background: var(--wx-color-secondary-hover, #e9eaed);
		overflow: hidden;
	}
	.bar {
		height: 100%;
		border-radius: 3px;
		background: var(--wx-color-primary);
		transition: width 0.3s;
	}
	.done .bar {
		background: var(--wx-color-success);
	}
	.value {
		width: 36px;
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
</style>
