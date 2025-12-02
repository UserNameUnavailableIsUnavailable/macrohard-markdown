<template>
  <aside-container type="left" width="15%" visible>
    <div style="text-align: center;">
      <a style="color: inherit; text-decoration: none;"
        v-if="metadata.website?.homepage" :href="metadata.website.homepage">
        <img v-if="metadata.website.logo" :src="metadata.website.logo" :alt="metadata.website.name ?? metadata.website.homepage" />
        <p v-else-if="metadata.website.name">{{ metadata.website.name }}</p>
        <p v-else>{{ metadata.website.homepage }}</p>
      </a>
    </div>
    <directory-container :directory="directory" :back="metadata.sidebar?.back" />
  </aside-container>
</template>

<script lang="ts" setup>
import { ref, watch } from 'vue';
import type { Metadata } from '@/scripts/markdown/Metadata';
import AsideContainer from '@/components/aside/AsideContainer.vue';
import type { SidebarItem } from '@/scripts/markdown/Sidebar';
import type { Directory, DirectoryItem } from '@/components/directory/Directory';
import DirectoryContainer from '@/components/directory/DirectoryContainer.vue';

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
