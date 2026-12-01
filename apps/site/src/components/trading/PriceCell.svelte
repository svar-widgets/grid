<script lang="ts">
	import type { ICellProps } from "@svar-ui/svelte-grid";
	import { formatPrice } from "../../data/format";

	let { row }: ICellProps = $props();

	const direction = $derived(
		row.price > row.prev ? "up" : row.price < row.prev ? "down" : ""
	);
	const fresh = $derived(row.flash > Date.now());
</script>

{#key row.flash}
	<span class="price {fresh ? direction : ''}">{formatPrice(row.price)}</span>
{/key}

<style>
	.price {
		padding: 2px 6px;
		border-radius: 4px;
		font-variant-numeric: tabular-nums;
	}
	.up {
		animation: flash-up 0.7s ease-out;
	}
	.down {
		animation: flash-down 0.7s ease-out;
	}
	@keyframes flash-up {
		from {
			background: color-mix(
				in srgb,
				var(--wx-color-success) 35%,
				transparent
			);
		}
		to {
			background: transparent;
		}
	}
	@keyframes flash-down {
		from {
			background: color-mix(
				in srgb,
				var(--wx-color-danger) 35%,
				transparent
			);
		}
		to {
			background: transparent;
		}
	}
</style>
