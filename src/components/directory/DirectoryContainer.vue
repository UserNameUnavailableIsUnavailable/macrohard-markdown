<template>
  <ul>
    <directory-item
      v-for="(child, index) in props.directory"
      :key="index"
      :item="child"
      @update:expanded="expanded[index] = $event"
    >
    </directory-item>
  </ul>
</template>

<script lang="ts" setup>
import DirectoryItem from './DirectoryItem.vue';
import type { Directory } from './Directory';
import { ref } from 'vue';

const props = defineProps<{
  directory: Directory; // 目录数据
}>();

const expanded = ref<Record<number, boolean>>({});
</script>

<style lang="scss" scoped>
ul {
  list-style: none; // 去掉默认的列表样式
  padding: 0; // 去掉默认的内边距
  padding-left: 1em; // 左侧内边距，形成缩进
}
</style>
