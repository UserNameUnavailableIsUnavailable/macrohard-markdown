<template>
	<ul v-bind="attrs">
		<slot />
	</ul>
</template>

<script lang="ts" setup>
withDefaults(defineProps<{
	attrs?: Record<string, string>;
}>(), {
	attrs: () => ({})
});
</script>
