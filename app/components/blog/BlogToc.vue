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
  updateActiveHeading();
  return tocItems;
});

const activatedIndices = ref<number[]>([]);

function updateActiveHeading() {
  const scrolledDistance = window.scrollY;
  const viewportHeight = window.innerHeight;
  const viewportScrollPos = scrolledDistance + viewportHeight; // viewport's bottom scroll position
  const newActivatedIndices = new Array<number>();
  props.headings.forEach(h => {
    const bbox = h.getBoundingClientRect();
    const bottomScrollPos = scrolledDistance + bbox.bottom; // heading's bottom scroll position
    if (bottomScrollPos <= viewportScrollPos) {
      const index = props.headings.indexOf(h);
      newActivatedIndices.push(index);
    }
  });
  activatedIndices.value = newActivatedIndices;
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
    scrollTarget.removeEventListener('scroll', updateActiveHeading);
  }
  if (nextTarget) {
    nextTarget.addEventListener('scroll', updateActiveHeading, { passive: true });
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

onMounted(() => {
  // if window is resize, we need to update the active heading as well, because the viewport height changes
  window.addEventListener('resize', updateActiveHeading);
});

onUnmounted(() => {
  window.removeEventListener('resize', updateActiveHeading);
  bindScrollTarget(null);
});
</script>

<style>
.header-anchor {
  display: none;
  /* 隐藏锚点图标 */
}
</style>
