<script lang="ts">
	import { Avatar } from "@svar-ui/svelte-core";
	import type { ICellProps } from "@svar-ui/svelte-grid";
	import { people } from "../../data/people";

	let { row }: ICellProps = $props();

	const person = $derived(people.find(p => p.id === row.id));
</script>

<div class="person">
	{#if person}<Avatar value={person} size={36} />{/if}
	<div class="info">
		<span class="name">{row.name}</span>
		<span class="email">{row.email}</span>
	</div>
</div>

<style>
	.person :global(.wx-avatar-root) {
		display: flex;
	}
	.person {
		display: flex;
		align-items: center;
		gap: 10px;
		height: 100%;
		min-width: 0;
	}
	.info {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 18px;
	}
	.name {
		font-weight: 500;
	}
	.name,
	.email {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.email {
		font-size: 12px;
		color: var(--wx-color-font-alt);
	}
</style>
