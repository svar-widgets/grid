<script lang="ts">
	import { onMount } from "svelte";
	import { Slider } from "@svar-ui/svelte-core";
	import type { IInlineEditorProps } from "@svar-ui/svelte-grid";

	let { editor, onsave, onapply, oncancel }: IInlineEditorProps = $props();

	const config = $derived(
		(editor.config || {}) as { min?: number; max?: number; step?: number }
	);
	const value = $derived(Number(editor.value) || 0);

	let node: HTMLDivElement;
	onMount(() => {
		node.querySelector("input")?.focus();

		const outside = (ev: PointerEvent) => {
			if (!node.contains(ev.target as Node)) onsave(true);
		};
		document.addEventListener("pointerdown", outside, true);
		return () => document.removeEventListener("pointerdown", outside, true);
	});

	function onkeydown(ev: KeyboardEvent) {
		if (ev.key === "Tab") return;
		ev.stopPropagation();
		if (ev.key === "Enter") onsave();
		else if (ev.key === "Escape") oncancel();
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div class="slider-editor" bind:this={node} role="group" {onkeydown}>
	<Slider
		{value}
		min={config.min ?? 0}
		max={config.max ?? 100}
		step={config.step ?? 1}
		onchange={({ value }: { value: number }) => onapply(value)}
	/>
	<span class="value">{value}%</span>
</div>

<style>
	.slider-editor {
		--wx-slider-track-height: 6px;
		--wx-slider-track-border-radius: 3px;
		display: flex;
		align-items: center;
		gap: 8px;
		width: 100%;
		height: 100%;
		padding: 0 8px;
		background: var(--wx-background);
		border: 1px solid var(--wx-color-primary);
	}
	.slider-editor :global(.wx-slider) {
		flex: 1;
		width: auto;
		min-width: 0;
	}
	.value {
		width: 36px;
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
</style>
