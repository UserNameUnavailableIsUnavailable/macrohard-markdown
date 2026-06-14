<template>
  <section class="bibliography" v-bind="attrs">
    <slot />
  </section>
</template>

<script lang="ts" setup>
defineProps<{
  attrs: Record<string, string>;
}>();
</script>
