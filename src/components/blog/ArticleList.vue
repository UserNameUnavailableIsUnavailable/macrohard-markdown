<!-- 文章列表，显示在左侧 -->
<template>
  <div>
    <div style="text-align: center;">
      <img v-if="metadata.website?.logo" :src="metadata.website.logo" style="width: 1.5em;">
      &nbsp;
      <a style="color: inherit; text-decoration: none; font-size: 1.5em;" v-if="metadata.website?.homepage && metadata.website?.name" :href="metadata.website.homepage">{{ metadata.website.name }}</a>
    </div>
    <ul>
      <Item v-for="(child, index) in props.metadata?.sidebar?.children" :item="child" :key="index" />
    </ul>
  </div>
</template>

<script lang="ts" setup>
import type { Metadata } from '@/scripts/markdown/Metadata';
import Item from './ArticleListItem.vue';
import { Transition } from 'vue';

const props = defineProps<{
  metadata: Metadata
}>();
</script>

<style lang="scss" scoped>
ul {
  list-style: none;
  padding: 0;
}
</style>
