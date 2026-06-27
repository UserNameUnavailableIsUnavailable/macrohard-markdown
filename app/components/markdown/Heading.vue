<template>
  <component :is="tag" v-bind="attrs">
    <span v-if="number" class="heading-number">{{ number }}</span>
    <slot />
  </component>
</template>

<script lang="ts" setup>
withDefaults(defineProps<{
  tag: string;
  attrs?: Record<string, string>;
  number?: string;
}>(), {
  attrs: () => ({})
});
</script>

<style scoped>
.heading-number {
  margin-right: 1em;
}
</style>
