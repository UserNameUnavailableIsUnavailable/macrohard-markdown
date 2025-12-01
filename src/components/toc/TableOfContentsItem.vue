<template>
  <li :style="{ paddingLeft: indent }">
    <a
      v-if="props.item.nameType==='html'"
      v-html="props.item.name"
      :class="{ activated: props.activated }"
      @click="$event.preventDefault(); onClickAnchor(props.item.el)"
    ></a>
    <a
      v-else-if="props.item.nameType==='text'"
      :class="{ activated: props.activated }"
    >{{ props.item.name }}</a>
    <a
      v-else-if="props.item.nameType==='markdown'"
      v-html="resolveMarkdownName(props.item.name)"
      :class="{ activated: props.activated }"
      @click="$event.preventDefault(); onClickAnchor(props.item.el)"
    ></a>
  </li>
</template>

<script lang="ts" setup>
import { computed } from 'vue';
import type { TableOfContentsItem } from './TableOfContents';
import { Parser } from '@/scripts/markdown/Parser';

const props = defineProps<{
  body?: HTMLElement;
  item: TableOfContentsItem;
  activated?: boolean;
}>();

const indent = computed(
  () => `${props.item.level * 0.5}em`
); // 根据标题级别计算缩进

function onClickAnchor(el: HTMLElement) {
  // 设置锚点，使得页面跳转到对应位置
  if (el.id) {
    window.location.hash = `#${el.id}`;
  }
  // 跳转位置存在偏移，进行调整
  const top = el.offsetTop - el.offsetHeight;
  props.body?.scrollTo({
    top: top,
    behavior: 'smooth',
  });
}

const markdownParser = new Parser({
  format: "html"
});
const htmlParser = new DOMParser();

function resolveMarkdownName(str: string) {
  markdownParser.parse(str);
  const html = markdownParser.content;
  const doc = htmlParser.parseFromString(html, "text/html");
  // <body><p>{ get this }</p></body>
  const p = doc.body?.firstChild as HTMLParagraphElement;
  const ret = p?.innerHTML ?? str;
  return ret;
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
  background: gray;
  border-radius: 4px;
  transition: background 0.2s;
}
</style>
