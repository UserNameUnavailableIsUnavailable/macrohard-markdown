<template>
    <ol v-bind="attrs">
        <slot />
    </ol>
</template>

<script lang="ts" setup>
withDefaults(defineProps<{
    attrs?: Record<string, string>;
}>(), {
    attrs: () => ({})
});
</script>
