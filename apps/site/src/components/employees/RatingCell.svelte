<script lang="ts">
	import type { ICellProps } from "@svar-ui/svelte-grid";

	let { row, column, api }: ICellProps = $props();

	const stars = [1, 2, 3, 4, 5];
	const value = $derived(Number(row[column.id!]) || 0);
	let hover = $state(0);

	function rate(n: number) {
		api.exec("update-cell", { id: row.id, column: column.id!, value: n });
	}
</script>

<div
	class="rating"
	data-action="ignore-click"
	role="group"
	aria-label="Rating"
	onmouseleave={() => (hover = 0)}
>
	{#each stars as n (n)}
		<button
			class="star"
			class:on={n <= (hover || value)}
			aria-pressed={n === value}
			aria-label="{n} of 5"
			onmouseenter={() => (hover = n)}
			onclick={() => rate(n)}
		>
			<svg viewBox="0 0 24 24" width="18" height="18">
				<path
					d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z"
				/>
			</svg>
		</button>
	{/each}
</div>

<style>
	.rating {
		display: flex;
		align-items: center;
		height: 100%;
	}
	.star {
		display: flex;
		padding: 1px;
		border: none;
		background: none;
		cursor: pointer;
		fill: var(--wx-color-font-disabled);
	}
	.star.on {
		fill: #f5b301;
	}
	.star:focus-visible {
		outline: 1px solid var(--wx-color-primary);
	}
</style>
