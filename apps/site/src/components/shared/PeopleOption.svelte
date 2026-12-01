<script lang="ts">
	import { Avatar } from "@svar-ui/svelte-core";
	import type { IPerson } from "../../data/people";

	type Props = {
		data?: IPerson | IPerson[];
	};

	let { data }: Props = $props();
	const list = $derived(Array.isArray(data) ? data : data ? [data] : []);

	const text = $derived(
		list.length > 3
			? `${list.length} people`
			: list.length > 1
				? `${list[0].name} +${list.length - 1}`
				: list[0]?.name || ""
	);
</script>

{#if list.length}
	<div class="people">
		<div class="avatars" style="width:{24 + (list.length - 1) * 18}px">
			<Avatar value={list} size={24} />
		</div>
		<span class="name">{text}</span>
	</div>
{/if}

<style>
	.avatars :global(.wx-avatar-root) {
		display: flex;
	}
	.people {
		display: flex;
		align-items: center;
		gap: 8px;
		height: 100%;
		min-width: 0;
	}
	.avatars {
		flex-shrink: 0;
		max-width: 96px;
	}
	.name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
