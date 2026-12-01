<script lang="ts">
	import type { ICountry } from "../../data/employees";

	type Props = {
		data?: ICountry;
	};

	let { data }: Props = $props();
</script>

{#if data}
	<span class="country"
		><span class="flag">{data.flag}</span>{data.label}</span
	>
{/if}

<style>
	.country {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		white-space: nowrap;
	}
	.flag {
		font-size: 18px;
		line-height: 1;
	}
</style>
