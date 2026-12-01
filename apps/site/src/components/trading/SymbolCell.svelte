<script lang="ts">
	import type { ICellProps } from "@svar-ui/svelte-grid";

	let { row }: ICellProps = $props();
</script>

<div class="symbol">
	<span class="ticker">{row.symbol}</span>
	<span class="name">{row.name}</span>
</div>

<style>
	.symbol {
		display: flex;
		flex-direction: column;
		justify-content: center;
		height: 100%;
		min-width: 0;
		line-height: 16px;
	}
	.ticker {
		font-weight: 500;
	}
	.name {
		font-size: 12px;
		color: var(--wx-color-font-alt);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
