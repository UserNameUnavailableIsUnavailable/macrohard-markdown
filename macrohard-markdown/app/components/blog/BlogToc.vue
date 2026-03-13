<template>
  <aside-container type="right">
    <toc-container :toc="toc" :activated-indices="activatedIndices" :scroll-container="scrollContainer" />
  </aside-container>
</template>

<script lang="ts" setup>
import AsideContainer from '@/components/aside/AsideContainer.vue';
import TocContainer from '@/components/toc/TableOfContentsContainer.vue';
import { computed, onUnmounted, ref, watch } from 'vue';
import type { TableOfContents, TableOfContentsItem } from '@/components/toc/TableOfContents';

const props = defineProps<{
  headings: HTMLHeadingElement[]; // 文章中的标题元素列表
  scrollContainer: Element; // 滚动容器
}>();

const toc = computed(() => {
  const tocItems: TableOfContents = [];
  props.headings.forEach((heading) => {
    const level = parseInt(heading.tagName.substring(1));
    const item: TableOfContentsItem = {
      level: level,
      target: heading,
      html: heading.innerHTML
    };
    tocItems.push(item);
  });
  return tocItems;
});

const activatedIndices = ref<number[]>([]);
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
  if (!props.headings || props.headings.length === 0) {
    activatedIndices.value = [];
    return;
  }
  // for each heading, check if its containing section is currently within the scroll viewport
  const { scrollTop } = getScrollMetrics();
  const viewportHeight = props.scrollContainer.clientHeight;
  const scrollBottom = scrollTop + viewportHeight;
  const newActivatedIndices: number[] = [];
  props.headings.forEach((heading, index) => {
    const bbox = heading.getBoundingClientRect();
    const headingTop = bbox.top + scrollTop;
    if (headingTop < scrollBottom) { // the heading is already scrolled past the bottom of the viewport
      // Mark this heading as activated
      newActivatedIndices.push(index);
    }
  });
  activatedIndices.value = newActivatedIndices;
}

function onScroll() {
  // if (rafId !== null) {
  //   cancelAnimationFrame(rafId);
  // }
  // rafId = requestAnimationFrame(() => {
  //   rafId = null;
  //   updateActiveHeading();
  // });
  updateActiveHeading();
}

function findScrollAncestor(el: Element | null): Element | Window {
  while (el) {
    const style = getComputedStyle(el);
    const overflowY = style.overflowY;
    if (overflowY === 'auto' || overflowY === 'scroll') {
      return el;
    }
    el = el.parentElement;
  }
  return window;
}

let scrollTarget: Element | Window | null = null; // 当前监听滚动事件的目标

function bindScrollTarget(nextTarget: Element | Window | null) {
  if (scrollTarget) {
    scrollTarget.removeEventListener('scroll', onScroll);
  }
  if (nextTarget) {
    nextTarget.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  scrollTarget = nextTarget;
}

watch(() => props.scrollContainer, (newContainer) => {
  const scrollAncestor = findScrollAncestor(newContainer);
  if (scrollAncestor) {
    bindScrollTarget(scrollAncestor);
  } else {
    bindScrollTarget(window);
  }
}, { immediate: true });

onUnmounted(() => {
  bindScrollTarget(null);
});

</script>

<style>
.header-anchor {
  display: none;
  /* 隐藏锚点图标 */
}
</style>
