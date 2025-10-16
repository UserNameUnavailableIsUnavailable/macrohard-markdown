<template>
  <!-- 当前项 -->
  <li>
    <div class="item">
      <a
        class="chevron"
        :class="{ expanded: expanded, hidden: !chevronVisible }" @click="onClickChevron"
      >
      </a>
      &nbsp;
      <a :href="item.href" class="link" :class="{ activated: activated, hidden: !chevronVisible }">
        <!-- 项目名称 -->
        <span
          v-if="item.nameType==='html'" v-html="item.name"
        ></span>
        <span
          v-else-if="item.nameType==='text'"
        >{{ item.name }}</span>
        <span
          v-else-if="item.nameType==='markdown'"
          v-html="resolveMarkdownName(item.name)"
        ></span>
      </a>
    </div>
  </li>
  <ul
    v-if="item.children && item.children.length > 0"
    v-show="expanded"
  >
    <directory-item v-for="(child, index) in item.children" :key="index" :item="child" @update:expanded="expanded = $event">
    </directory-item>
  </ul>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from 'vue';
import type { DirectoryItem } from './Directory';
import { Parser } from '@/scripts/markdown/Parser';

const props = defineProps<{
  item: DirectoryItem
}>();

const emits = defineEmits<{
  (e: 'update:expanded', value: boolean): void
}>();

const expanded = ref(props.item.expanded);

// 是否显示展开/折叠图标（隐藏状态下仍然占用空间以保持对齐）
const chevronVisible = computed(() => {
  return props.item.children && props.item.children.length > 0;
});

const onClickChevron = () => {
  expanded.value = !expanded.value;
};

const activated = computed(
  () => {
    const href = decodeURIComponent(window.location.pathname); // 解码地址栏路径，正确处理包含空格等特殊字符的路径
    const ret = props.item.href === href; // 如果锚点指向的路径与地址栏的路径相等，则设置为激活
    return ret;
  }
);

watch([activated, expanded], ([newActivated, newExpanded]) => {
  if (newActivated || newExpanded) {
    emits('update:expanded', true); // 当前节点激活或展开后，告知上级展开
  }
}, { immediate: true });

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
ul {
  list-style: none; // 去掉默认的列表样式
  padding: 0; // 去掉默认的内边距
  padding-left: 1em; // 左侧内边距，形成缩进
}

a {
  padding: 0.25em;
  display: inline-block; // 与 chevron 在同一行，以块状显示
  color: inherit; // 继承父元素的字体颜色
}

a:hover {
  // 悬停时，使用预设的链接颜色（color: inherit 失效）
  font-weight: bolder; // 激活状态下，文字加粗
  color: inherit; // 继承父元素的字体颜色
}

a.activated {
  background: gray;
  border-radius: 4px;
  transition: background 0.2s;
}

.chevron {
  margin-left: 0.5em;
  user-select: none;
  position: static;
  cursor: pointer;
  transition: transform 0.5s;
  transform: rotate(0deg);
}

.chevron.hidden {
  // 预留位置，但不显示
  visibility: hidden;
}

.chevron::after {
  display: inline-block;
  transition: transform 0.5s;
  border-style: solid;
  border-width: 0.15em 0.15em 0 0;
  content: '';
  height: 0.3em;
  width: 0.3em;
  left: -0.25em;
  top: 0.50em;
  position: relative;
  transform: rotate(45deg);
  vertical-align: top;
}

.chevron.expanded::after {
  transform: rotate(135deg);
}

.item {
  display: flex;
  align-items: center; // 垂直居中
}
</style>
