<template>
	<span><code :class="codeClass" v-bind="codeAttrs">{{ code }}</code></span>
</template>

<script lang="ts" setup>
const props = withDefaults(defineProps<{
	code: string;
	attrs?: Record<string, string>;
}>(), {
	attrs: () => ({})
});

const codeAttrs = computed(() => {
	const attrs: Record<string, string> = {};
	for (const [name, value] of Object.entries(props.attrs ?? {})) {
		if (name === 'class') continue;
		attrs[name] = value;
	}
	return attrs;
});

const codeClass = computed(() => {
	const classes = (props.attrs?.class ?? '').split(' ').filter(Boolean);
	if (!classes.some(name => name.startsWith('language-'))) {
		classes.push('language-plain');
	}
	return classes.join(' ');
});
</script>
