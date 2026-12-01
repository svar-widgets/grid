<script lang="ts">
	import type { ICellProps } from "@svar-ui/svelte-grid";
	import TagOption from "./TagOption.svelte";
	import type { ITag } from "../../data/tasks";

	let { row, column }: ICellProps = $props();

	const tags = $derived.by(() => {
		const value = row[column.id!];
		const ids = Array.isArray(value) ? value : [value];
		const options = (column.options || []) as ITag[];
		return ids
			.map(id => options.find(o => o.id === id))
			.filter(Boolean) as ITag[];
	});
</script>

<TagOption data={tags} />
