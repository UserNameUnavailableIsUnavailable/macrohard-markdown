<template>
	<template v-if="unwrap">
		<slot />
	</template>
	<p v-else v-bind="attrs">
		<slot />
	</p>
</template>

<script lang="ts" setup>
withDefaults(defineProps<{
	attrs?: Record<string, string>;
	unwrap?: boolean;
}>(), {
	attrs: () => ({}),
	unwrap: false
});
</script>