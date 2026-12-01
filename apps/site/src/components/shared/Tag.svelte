<script lang="ts">
	type Props = {
		label: string;
		color: string;
	};

	let { label, color }: Props = $props();
</script>

<span class="tag" style="--tag-color:{color}">
	{label}
</span>

<style>
	.tag {
		display: inline-flex;
		align-items: center;
		height: 24px;
		padding: 0 10px;
		border-radius: 12px;
		white-space: nowrap;
		font-size: 13px;
		line-height: 1;
		color: var(--tag-color);
		background: color-mix(in srgb, var(--tag-color) 14%, transparent);
	}
</style>
