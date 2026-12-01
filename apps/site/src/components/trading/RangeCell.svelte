<script lang="ts">
	import type { ICellProps } from "@svar-ui/svelte-grid";
	import { formatPrice } from "../../data/format";

	let { row }: ICellProps = $props();

	const position = $derived(
		row.high > row.low
			? ((row.price - row.low) / (row.high - row.low)) * 100
			: 50
	);
</script>

<div class="range">
	<div class="track">
		<div class="marker" style="left:{position}%"></div>
	</div>
	<div class="labels">
		<span>{formatPrice(row.low)}</span>
		<span>{formatPrice(row.high)}</span>
	</div>
</div>

<style>
	.range {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 6px;
		height: 100%;
		width: 100%;
	}
	.track {
		position: relative;
		height: 4px;
		border-radius: 2px;
		background: linear-gradient(
			90deg,
			var(--wx-color-danger),
			var(--wx-color-font-disabled),
			var(--wx-color-success)
		);
	}
	.marker {
		position: absolute;
		top: -4px;
		width: 4px;
		height: 12px;
		margin-left: -2px;
		border-radius: 2px;
		background: var(--wx-color-font);
		transition: left 0.3s;
	}
	.labels {
		display: flex;
		justify-content: space-between;
		font-size: 11px;
		line-height: 12px;
		color: var(--wx-color-font-alt);
		font-variant-numeric: tabular-nums;
	}
</style>
