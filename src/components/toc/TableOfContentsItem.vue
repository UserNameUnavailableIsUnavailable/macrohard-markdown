<template>
  <li :style="{ paddingLeft: indent }">
    <a
      v-if="props.item.isNameHtml"
      v-html="props.item.name"
      :class="{ activated: props.activated }"
      :href="props.item.href"
      @click="onClickAnchor(props.item.href)"
    ></a>
    <a
      v-else
      :class="{ activated: props.activated }"
      :href="props.item.href"
    >{{ props.item.name }}</a>
  </li>
</template>

<script lang="ts" setup>
import { computed } from 'vue';
import type { TableOfContentsItem } from './TableOfContents';

const props = defineProps<{
  item: TableOfContentsItem;
  activated?: boolean;
}>();

const indent = computed(
  () => `${props.item.level * 0.5}em`
); // 根据标题级别计算缩进

function onClickAnchor(selector: string) {
  const el = document.querySelector(selector);
  el?.scrollIntoView({ behavior: 'smooth' });
}
</script>

<style lang="scss" scoped>
a {
  padding: 0.25em;
  display: inline-block;
  color: inherit;
  text-decoration: none;
  cursor: pointer; // 默认光标
}

a:hover {
  font-weight: bold;
}

a.activated {
  background: gray;
  border-radius: 4px;
  transition: background 0.2s;
}
</style>
