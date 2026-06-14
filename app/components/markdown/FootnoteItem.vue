<template>
  <li v-bind="attrs">
    <slot />
  </li>
</template>

<script lang="ts" setup>
defineProps<{
  id: string;
  attrs: Record<string, string>;
}>();
</script>
