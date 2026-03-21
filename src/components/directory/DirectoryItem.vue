<template>
  <!-- 当前项 -->
  <li>
    <div class="item">
      <!-- <a
        class="chevron"
        :class="{ expanded: expanded, hidden: !chevronVisible }" @click="onClickChevron"
      >
      </a> -->
      <el-icon>
        <Folder @click="toggleExpand()" v-if="isDirectory && !expanded" class="expand-toggle-button" />
        <FolderOpened @click="toggleExpand()" v-else-if="isDirectory && expanded" class="expand-toggle-button" />
        <Document @click="goto(router, item.href)" v-else />
      </el-icon>
      &nbsp;
      <a :href="item.href" @click.prevent="goto(router, item.href);" class="link" :class="{ activated: activated, hidden: !isDirectory }">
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
import { ElIcon } from 'element-plus';
import { Folder, FolderOpened, Document } from '@element-plus/icons-vue';
import { computed, ref, watch } from 'vue';
import type { DirectoryItem } from './Directory';
import { Parser } from '@/scripts/markdown/Parser';
import { useRouter } from 'vue-router';
import goto from '@/view/goto';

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
@use "./style.scss";
</style>
