<script lang="ts">
	import Tag from "./Tag.svelte";
	import type { ITag } from "../../data/tasks";

	type Props = {
		data?: ITag | ITag[];
	};

	let { data }: Props = $props();
	const tags = $derived(Array.isArray(data) ? data : data ? [data] : []);
</script>

<div class="tags">
	{#each tags as tag (tag.id)}
		<Tag label={tag.label} color={tag.color} />
	{/each}
</div>

<style>
	.tags {
		display: flex;
		align-items: center;
		gap: 4px;
		height: 100%;
		overflow: hidden;
	}
</style>
