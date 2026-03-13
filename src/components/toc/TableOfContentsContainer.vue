<template>
  <ul>
    <toc-item v-for="(item, index) in toc" :key="index" :item="item" :activated="activatedIndices.includes(index)" :scroll-container="scrollContainer" />
  </ul>
</template>

<script lang="ts" setup>
import type { TableOfContents } from './TableOfContents';
import TocItem from './TableOfContentsItem.vue';

const props = defineProps<{
  scrollContainer: HTMLElement; // 与目录对应的内容区域
  toc: TableOfContents; // 目录数据
  activatedIndices: number[]; // 激活的标题索引
}>();
</script>

<style lang="scss" scoped>
ul {
  list-style: none; // 去掉默认的列表样式
  padding: 0; // 去掉默认的内边距
  margin: 0;
}
</style>
