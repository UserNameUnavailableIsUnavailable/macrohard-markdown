<template>
  <div :id="`ref-${id}`" class="bibliography-item">
    <InPlaceHtml :html="html" />
  </div>
</template>

<script lang="ts" setup>
import InPlaceHtml from '@/components/InPlaceHtml.vue';

defineProps<{
  id: string;
  html: string;
}>();
</script>
