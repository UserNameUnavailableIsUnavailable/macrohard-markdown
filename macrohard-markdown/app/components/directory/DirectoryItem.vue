<template>
  <!-- 当前项 -->
  <li>
    <div class="item">
      <span class="dir-icon" @click="toggleExpand()">
        <UIcon v-if="isDirectory && !expanded" name="i-heroicons-folder" class="expand-toggle-button" />
        <UIcon v-else-if="isDirectory && expanded" name="i-heroicons-folder-open" class="expand-toggle-button" />
        <UIcon v-else name="i-heroicons-document" />
      </span>
      &nbsp;
      <a :href="item.href" @click.prevent="router.push(item.href); toggleExpand()" class="link" :class="{ activated: activated, hidden: !isDirectory }">
        <!-- 项目名称 -->
        <span v-if="item.nameType === 'html'" v-html="item.name"></span>
        <span v-else-if="item.nameType === 'text'">{{ item.name }}</span>
        <span v-else-if="item.nameType === 'markdown'" v-html="resolveMarkdownName(item.name)"></span>
      </a>
    </div>
  </li>
  <ul v-if="item.children && item.children.length > 0" v-show="expanded">
    <directory-item v-for="(child, index) in item.children" :key="index" :item="child"
      @update:expanded="expanded = $event">
    </directory-item>
  </ul>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from 'vue';
import type { DirectoryItem } from './Directory';
import { Parser } from '@/assets/scripts/markdown/Parser';

const props = defineProps<{
  item: DirectoryItem
}>();

const emits = defineEmits<{
  (e: 'update:expanded', value: boolean): void
}>();

const router = useRouter();

const expanded = ref(props.item.expanded);

// 是否显示展开/折叠图标（隐藏状态下仍然占用空间以保持对齐）
const isDirectory = computed(() => {
  return props.item.children && props.item.children.length > 0;
});

const toggleExpand = () => {
  if (isDirectory.value) {
    expanded.value = !expanded.value;
  }
};

const activated = computed(
  () => {

    const standardize = (href: string) => {
      // remove .html extension, index suffix, and trailing slash
      if (href.endsWith('.html')) {
        href = href.slice(0, -5);
      }
      if (href.endsWith('/index')) {
        href = href.slice(0, -6);
      }
      if (href.endsWith('/')) {
        href = href.slice(0, -1);
      }
      return href;
    };
    const itemHref = props.item.href;
    const currentHref = decodeURIComponent(window.location.pathname);
    return standardize(itemHref) === standardize(currentHref);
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

function resolveMarkdownName(str: string) {
  markdownParser.parse(str);
  const html = markdownParser.content;
  const tempDiv = document.createElement("div");
  tempDiv.innerHTML = html;
  // <div><p>{ get this }</p></div>
  const p = tempDiv.firstChild as HTMLParagraphElement;
  const ret = p?.innerHTML ?? str;
  return ret;
}
</script>

<style lang="scss" scoped>
@use "./style.scss";
</style>
