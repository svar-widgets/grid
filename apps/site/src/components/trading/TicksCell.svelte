<script lang="ts">
	import type { ICellProps } from "@svar-ui/svelte-grid";
	import { HISTORY_SIZE } from "../../data/trading";

	let { row }: ICellProps = $props();

	const HEIGHT = 28;
	const STEP = 4;

	const bars = $derived.by(() => {
		const history = row.history as number[];
		const min = Math.min(...history);
		const range = Math.max(...history) - min || 1;
		const offset = HISTORY_SIZE - history.length;
		return history.map((price, i) => {
			const h = 3 + ((price - min) / range) * (HEIGHT - 3);
			return {
				x: (offset + i) * STEP,
				y: HEIGHT - h,
				h,
				up: i === 0 || price >= history[i - 1],
			};
		});
	});
</script>

<div class="box">
	<svg
		class="ticks"
		viewBox="0 0 {HISTORY_SIZE * STEP} {HEIGHT}"
		preserveAspectRatio="none"
		aria-hidden="true"
	>
		{#each bars as bar, i (i)}
			<rect
				x={bar.x}
				y={bar.y}
				width={STEP - 1}
				height={bar.h}
				class={bar.up ? "up" : "down"}
			/>
		{/each}
	</svg>
</div>

<style>
	.box {
		display: flex;
		align-items: center;
		height: 100%;
		width: 100%;
	}
	.ticks {
		display: block;
		width: 100%;
		height: 28px;
	}
	.up {
		fill: var(--wx-color-success);
	}
	.down {
		fill: var(--wx-color-danger);
	}
</style>
