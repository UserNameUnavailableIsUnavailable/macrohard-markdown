<template>
  <aside-container type="right">
    <toc-container :toc="toc" :activated-indices="activatedIndices" :body="body" />
  </aside-container>
</template>

<script lang="ts" setup>
import AsideContainer from '@/components/aside/AsideContainer.vue';
import TocContainer from '@/components/toc/TableOfContentsContainer.vue';
import { onUnmounted, ref, watch } from 'vue';
import type { TableOfContents, TableOfContentsItem } from '@/components/toc/TableOfContents';

const props = defineProps<{
  body: HTMLElement; // 与目录对应的内容区域
  scrollContainer?: HTMLElement | null; // 滚动容器
}>();

const toc = ref<TableOfContents>([]);
const activatedIndices = ref<number[]>([]);
const headings: HTMLHeadingElement[] = [];
let rafId: number | null = null;

function getScrollMetrics() {
  if (scrollTarget && scrollTarget !== window) {
    const container = scrollTarget as HTMLElement;
    return {
      scrollTop: container.scrollTop,
      containerTop: container.getBoundingClientRect().top
    };
  }
  return {
    scrollTop: window.scrollY,
    containerTop: 0
  };
}

function updateActiveHeading() {
  if (headings.length === 0) {
    activatedIndices.value = [];
    return;
  }
  const { scrollTop, containerTop } = getScrollMetrics();
  const threshold = 8;
  const currentTop = scrollTop + threshold;
  let activeIndex = 0;

  for (let i = 0; i < headings.length; i++) {
    const rect = headings[i].getBoundingClientRect();
    const offsetTop = rect.top - containerTop + scrollTop;
    if (offsetTop <= currentTop) {
      activeIndex = i;
    } else {
      break;
    }
  }

  activatedIndices.value = [activeIndex];
}

function onScroll() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
  }
  rafId = requestAnimationFrame(() => {
    rafId = null;
    updateActiveHeading();
  });
}

let tocObserver: MutationObserver | null = null;

let scrollTarget: HTMLElement | Window | null = null; // 当前监听滚动事件的目标

function bindScrollTarget(nextTarget: HTMLElement | Window | null) {
  if (scrollTarget) {
    scrollTarget.removeEventListener('scroll', onScroll);
  }
  if (nextTarget) {
    nextTarget.addEventListener('scroll', onScroll, { passive: true });
  }
  scrollTarget = nextTarget;
}

function isScrollable(el: HTMLElement) {
  const overflowY = window.getComputedStyle(el).overflowY;
  const canScroll = overflowY === 'auto' || overflowY === 'scroll';
  return canScroll && el.scrollHeight > el.clientHeight;
}

watch(
  [() => props.body, () => props.scrollContainer],
  ([newEl, newScrollContainer], [_oldEl, _oldScrollContainer]) => {
    if (!newEl) {
      return;
    }
    updateHeadings();
    updateActiveHeading();
    if (newScrollContainer && isScrollable(newScrollContainer)) {
      bindScrollTarget(newScrollContainer);
    } else {
      // find the nearest scrollable ancestor of the newEl
      let scrollableAncestor: HTMLElement | null = newEl;
      while (scrollableAncestor) {
        if (isScrollable(scrollableAncestor)) {
          break;
        }
        scrollableAncestor = scrollableAncestor.parentElement;
      }
      bindScrollTarget(scrollableAncestor ?? window);
    }

    tocObserver?.disconnect(); // 断开之前的观察器
    tocObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.addedNodes.length > 0) {
          // 增加标题节点或删除标题节点时，更新目录
          updateHeadings();
          updateActiveHeading();
          break;
        }
      }
    });
    tocObserver.observe(newEl, { childList: true, subtree: true });
  },
  { immediate: true }
);

onUnmounted(() => {
  bindScrollTarget(null);
  tocObserver?.disconnect();
});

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
