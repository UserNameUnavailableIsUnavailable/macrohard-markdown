<!-- 页脚 -->
<template>
  <div v-html="props.html"></div>
</template>

<script lang="ts" setup>
const props = defineProps<{
  html: string
}>();
</script>
