<template>
  <aside-container type="left">
    <directory-container :directory="directory" :back="metadata.tree?.back" />
  </aside-container>
</template>

<script lang="ts" setup>
import { ref, watch } from 'vue';
import type { Metadata } from '@/assets/scripts/markdown/types';
import type { Item } from '@/assets/scripts/markdown/types';
import type { Directory, DirectoryItem } from '@/components/directory/Directory';
import DirectoryContainer from '@/components/directory/DirectoryContainer.vue';
import AsideContainer from '@/components/aside/AsideContainer.vue';

const props = defineProps<{
  metadata: Metadata
}>();

const directory = ref<Directory>([]);

function toDir(items: Item[], level: number): Directory {
  const dir: Directory = [];
  for (const item of items) {
    const dirItem: DirectoryItem = {
      name: item.title,
      type: item.type ?? "file",
      href: item.href,
      nameType: "markdown",
      expanded: item.expanded || level < 3,
    };
    if (item.items && item.items.length > 0) {
      dirItem.items = toDir(item.items, level + 1); // 递归处理子项
    }
    dir.push(dirItem); // 添加到目录中
  }
  return dir;
}

watch(() => props.metadata, (newMetadata) => {
  if (newMetadata.tree?.items) {
    console.log('Converting metadata tree to directory structure:', newMetadata.tree.items);
    directory.value = toDir(newMetadata.tree.items, 1);
  } else {
    directory.value = [];
  }
}, { immediate: true });
</script>
