<template>
  <li :style="{ paddingLeft: indent }">
    <a
      :class="{ activated: props.activated }"
      @click.prevent="onClickAnchor(props.item.target)"
    >
      <span v-html="props.item.html"></span>
    </a>
  </li>
</template>

<script lang="ts" setup>
import { computed } from 'vue';
import type { TableOfContentsItem } from './TableOfContents';
import { Parser } from '@/assets/scripts/markdown/Parser';

const props = defineProps<{
  scrollContainer: Element;
  item: TableOfContentsItem;
  activated?: boolean;
}>();

const indent = computed(
  () => `${props.item.level * 0.5}em`
); // 根据标题级别计算缩进

function onClickAnchor(el: HTMLElement | string) {
  if (typeof el === 'string') {
    el = document.getElementById(el) as HTMLElement;
    if (!el) {
      console.warn(`Element #${el} not found.`);
      return;
    }
  }
  // 设置锚点，使得页面跳转到对应位置
  if (el.id) {
    window.location.hash = `#${el.id}`;
  }
  // 跳转位置存在偏移，进行调整
  const top = el.offsetTop - el.offsetHeight;
  props.scrollContainer.scrollTo({
    top: top,
    behavior: 'smooth',
  });
}
</script>

<style lang="scss" scoped>
a {
  padding: 0.15em;
  display: inline-block;
  color: inherit;
}

a:hover {
  font-weight: bolder;
  color: inherit;
}

a.activated {
  border-left: solid 4px var(--ui-primary); // 激活状态下，显示蓝色边框
  background-color: color-mix(in srgb, var(--ui-primary) 20%, transparent); // 激活状态下，显示淡蓝色背景
  transition: background 0.5s;
}
</style>
