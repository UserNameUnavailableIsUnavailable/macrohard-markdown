<template>
  <ul style="font-size: 1.25em;">
    <li>
      <a v-if="props.back" :href="props.back" @click.prevent="router.push(props.back)">
        <UIcon name="material-symbols:arrow-top-left-rounded" />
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
import type { Directory } from './Directory';
import { ref } from 'vue';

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
