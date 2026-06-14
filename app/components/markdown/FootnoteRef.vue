<template>
  <sup><a class="footnote-ref" :href="`#fn${id}`" :id="`fnref${refId}`">{{ caption }}</a></sup>
</template>

<script lang="ts" setup>
defineProps<{
  id: string;
  refId: string;
  caption: string;
}>();
</script>
