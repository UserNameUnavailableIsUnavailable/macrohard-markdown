<template>
  <ul>
    <li>
      <a v-if="props.back" :href="props.back" @click.prevent="goto(router, props.back)">
        <folder-back />
        &nbsp;
        ⠒
      </a>
    </li>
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
import FolderBack from './FolderBack.vue';
import type { Directory } from './Directory';
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import goto from '@/view/goto';

const props = defineProps<{
  back?: string; // 返回链接
  directory: Directory; // 目录数据
}>();

const router = useRouter();

const expanded = ref<Record<number, boolean>>({});
</script>

<style lang="scss" scoped>
@use "./style.scss";
</style>
