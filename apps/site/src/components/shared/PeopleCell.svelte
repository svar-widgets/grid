<script lang="ts">
	import type { ICellProps } from "@svar-ui/svelte-grid";
	import PeopleOption from "./PeopleOption.svelte";
	import { getPeople } from "../../data/people";

	let { row, column }: ICellProps = $props();

	const list = $derived(getPeople(row[column.id!]));
</script>

<PeopleOption data={list} />
