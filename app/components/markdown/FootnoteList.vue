<template>
  <ol v-bind="attrs">
    <slot />
  </ol>
</template>

<script lang="ts" setup>
defineProps<{
  attrs: Record<string, string>;
}>();
</script>
