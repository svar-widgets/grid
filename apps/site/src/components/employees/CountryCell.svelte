<script lang="ts">
	import type { ICellProps } from "@svar-ui/svelte-grid";
	import CountryOption from "./CountryOption.svelte";
	import { countries } from "../../data/employees";

	let { row, column }: ICellProps = $props();

	const country = $derived(countries.find(c => c.id === row[column.id!]));
</script>

<div class="cell"><CountryOption data={country} /></div>

<style>
	.cell {
		display: flex;
		align-items: center;
		height: 100%;
		overflow: hidden;
	}
</style>
