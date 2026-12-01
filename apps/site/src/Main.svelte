<script lang="ts" module>
	import Tasks from "./demos/Tasks.svelte";
	import Employees from "./demos/Employees.svelte";
	import Trading from "./demos/Trading.svelte";

	export const demos = [
		{ id: "employees", label: "Employees", component: Employees },
		{ id: "tasks", label: "Tasks", component: Tasks },
		{ id: "trading", label: "Live Trading", component: Trading },
	];
</script>

<script lang="ts">
	type Props = {
		demo: string;
	};

	let { demo }: Props = $props();
	const active = $derived(
		demos.some(d => d.id === demo) ? demo : demos[0].id
	);
</script>

<div class="demo-wrapper">
	<div class="demo-scroll">
		{#each demos as d (d.id)}
			<div class="demo-page" class:hidden={d.id !== active}>
				{#if d.component === Trading}
					<Trading active={d.id === active} />
				{:else}
					<d.component />
				{/if}
			</div>
		{/each}
	</div>
</div>

<style>
	.demo-wrapper {
		height: 100%;
		margin: 0 auto;
		overflow-x: auto;
		overflow-y: hidden;
	}
	.demo-scroll {
		position: relative;
		min-width: 960px;
		height: 100%;
	}
	.demo-page {
		position: absolute;
		inset: 0;
	}
	.demo-page.hidden {
		visibility: hidden;
	}
	:global(.demo-grid) {
		box-sizing: border-box;
		height: 100%;
		padding: 0 2px 2px 0;
	}
	:global(.demo-grid.centered .wx-body .wx-cell:not(.wx-editor)) {
		padding-block: 0;
		line-height: calc(var(--row-height) - 1px);
	}
	:global(.demo-grid.centered .wx-editor > .wx-value) {
		padding-block: 0;
		line-height: calc(var(--row-height) - 3px);
	}
	:global(.demo-grid.centered .wx-editor .wx-multiselect) {
		line-height: normal;
	}
	:global(.demo-grid .wx-cell.right) {
		justify-content: flex-end;
		text-align: right;
	}
	:global(.demo-grid .wx-header .wx-cell.right .wx-text) {
		flex: 1;
	}
</style>
