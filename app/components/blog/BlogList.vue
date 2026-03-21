<template>
  <aside-container type="left">
    <directory-container :directory="directory" :back="metadata.sidebar?.back" />
  </aside-container>
</template>

<script lang="ts" setup>
import { ref, watch } from 'vue';
import type { Metadata } from '@/assets/scripts/markdown/types';
import type { SidebarItem } from '@/assets/scripts/markdown/Sidebar';
import type { Directory, DirectoryItem } from '@/components/directory/Directory';
import DirectoryContainer from '@/components/directory/DirectoryContainer.vue';
import AsideContainer from '@/components/aside/AsideContainer.vue';

const props = defineProps<{
  metadata: Metadata
}>();

const directory = ref<Directory>([]);

function toDir(children: SidebarItem[], level: number): Directory {
  const dir: Directory = [];
  for (const child of children) {
    const dirItem: DirectoryItem = {
      name: child.title,
      href: child.href,
      nameType: "markdown",
      expanded: level < 2 || (child.expanded ?? false),
    };
    if (child.children && child.children.length > 0) {
      dirItem.children = toDir(child.children, level + 1); // 递归处理子项
    }
    dir.push(dirItem); // 添加到目录中
  }
  return dir;
}

watch(() => props.metadata, (newMetadata) => {
  if (newMetadata.sidebar?.children) {
    directory.value = toDir(newMetadata.sidebar.children, 1);
  } else {
    directory.value = [];
  }
}, { immediate: true });
</script>
