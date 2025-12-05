<template>
  <aside-container type="right" width="15%" visible>
    <toc-container :toc="toc" :activated-indices="activatedIndices" :body="body" />
  </aside-container>
</template>

<script lang="ts" setup>
import AsideContainer from '@/components/aside/AsideContainer.vue';
import TocContainer from '@/components/toc/TableOfContentsContainer.vue';
import { ref, watch } from 'vue';
import type { TableOfContents, TableOfContentsItem } from '@/components/toc/TableOfContents';

const props = defineProps<{
  body: HTMLElement; // 与目录对应的内容区域
}>();

const toc = ref<TableOfContents>([]);
const activatedIndices = ref<number[]>([]);
const headings: HTMLHeadingElement[] = [];

function onScroll() {
  // 标题元素距离视口顶部可能存在距离相同的情况（使用 columns 进行布局）
  // 需要维护各个标题元素距离视口顶部的距离
  // 并根据距离远近进行筛选
  let index = 0;
  const candidates = headings.map(h => {
    const rect = h.getBoundingClientRect();
    return {
      index: index++, // 标题在 headings 中的索引
      distance: rect.top // 标题元素顶部到视口顶部的距离
    };
  });
  candidates.sort((x, y) => Math.abs(x.distance) - Math.abs(y.distance)); // 按照距离绝对值进行排序（升序）

  const positiveDistanceEls = []; // 距离是正数的元素
  const negativeDistanceEls = []; // 距离是负数的元素

  // 采用 columns 布局时，可能存在多个标题距离视口顶部距离相同的情况
  // 需要将这些标题都考虑进去
  if (candidates.length > 0) {
    const minDistance = Math.abs(candidates[0].distance); // 保存最小距离
    for (let i = 0; i < candidates.length; i++) {
      const item = candidates[i];
      if (Math.abs(item.distance) === minDistance) { // 距离相等
        if (item.distance >= 0) {
          positiveDistanceEls.push(item);
        } else {
          negativeDistanceEls.push(item);
        }
      } else { // 一旦不相等，说明后面的距离都更大（递增）
        break;
      }
    }
  }
  let activatedHeadings; // 当前激活的标题元素列表
  if (positiveDistanceEls.length > 0) { // 优先选择在视口下方的元素
    activatedHeadings = positiveDistanceEls;
  } else { // 否则选择在视口上方的元素
    activatedHeadings = negativeDistanceEls;
  }
  activatedIndices.value = activatedHeadings.map(e => e.index); // 取出待激活的标题索引
}

let tocObserver: MutationObserver | null = null;

watch(
  () => props.body,
  (newEl, oldEl) => {
    updateHeadings();
    onScroll();
    tocObserver?.disconnect(); // 断开之前的观察器
    tocObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.addedNodes.length > 0) {
          // 增加标题节点或删除标题节点时，更新目录
          updateHeadings();
          onScroll();
          break;
        }
      }
    });
    tocObserver.observe(newEl, { childList: true, subtree: true });
    oldEl?.removeEventListener('scroll', onScroll);
    newEl.addEventListener('scroll', onScroll);
  },
  { immediate: true }
);

function updateHeadings() {
  headings.length = 0;
  props.body?.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach(h => {
    headings.push(h as HTMLHeadingElement);
  });
  if (headings.length === 0) {
    toc.value = [];
    activatedIndices.value = [];
    return;
  }
  const result: TableOfContents = [];
  for (const heading of headings) {
    const level = parseInt(heading.tagName.substring(1)); // 获取标题级别
    const item = {
      name: heading.innerHTML, // 使用 innerHTML 以保留标题中的 HTML 结构
      nameType: "html",
      level,
      el: heading,
      activated: false // 是否为当前激活的标题
    } as TableOfContentsItem;
    result.push(item);
  }
  toc.value = result;
}
</script>

<style>
.header-anchor {
  display: none;
  /* 隐藏锚点图标 */
}
</style>
