<template>
  <Teleport v-if="metadata?.favicon" to="head">
    <link rel="icon" type="image/x-icon" :href="metadata.favicon" />
  </Teleport>
  <ImageViewer />
  <ArticleLayout v-if="metadata?.format === 'html'" :metadata="metadata" />
  <SlideLayout v-else-if="metadata?.format === 'revealjs'" :metadata="metadata" />
</template>

<script lang="ts" setup>
import ArticleLayout from '@/components/blog/ArticleLayout.vue';
import ImageViewer from './components/ImageViewer.vue';
import { onMounted, computed } from 'vue';
import SlideLayout from './components/presentation/SlideLayout.vue';
import type { Metadata } from './scripts/markdown/Metadata';

const metadata = computed(() => {
  const metadataTag = document.getElementById("__metadata__");
  if (metadataTag) {
    const textContent = metadataTag.textContent ? metadataTag.textContent : "{}";
    const metadata = JSON.parse(textContent) as Metadata;
    if (metadata.base) {
      console.log("Setting base URL:", metadata.base);
      // 如果设置了 base，则在 HTML 头部添加 <base> 标签
      const baseTag = document.createElement("base");
      baseTag.href = `${window.location.origin}/${metadata.base}`;
      document.head.appendChild(baseTag);
    }
    return metadata;
  }
  return null;
});

// @ts-expect-error this plugin provides no type info
import mermaid from "https://cdn.bootcdn.net/ajax/libs/mermaid/11.9.0/mermaid.esm.mjs"
mermaid.initialize({
  startOnLoad: false,
  theme: "default",
  flowchart: {
    useMaxWidth: true,
    htmlLabels: true
  },
  themeVariables: {
    fontSize: '24px'
  },
  securityLevel: "loose", // 允许使用外部资源
});

onMounted(() => {
  document.body.querySelectorAll("[width]").forEach(el => {
    const width = el.getAttribute("width");
    if (width) {
      (el as HTMLElement).style.width = width;
    }
  });
  document.body.querySelectorAll("[height]").forEach(el => {
    const height = el.getAttribute("height");
    if (height) {
      (el as HTMLElement).style.height = height;
    }
  });
  document.querySelectorAll("pre:has(> code[mermaid])").forEach((pre) => {
    const codeEl = pre.firstElementChild as HTMLElement;
    codeEl.getAttributeNames().forEach(attr => { // 保留所有属性
      if (attr !== "mermaid") { // 忽略 mermaid 属性
        pre.setAttribute(attr, codeEl.getAttribute(attr) || "");
      }
    });
    pre.classList.add("mermaid");
    const code = codeEl.textContent || "";
    const uniqueId = 'mermaid-' + Date.now();
    mermaid.render(uniqueId, code).then(({ svg }: { svg: string }) => {
      pre.innerHTML = svg;
    });
  });
});
</script>

<style lang="scss">
@use "@/styles/default.scss";
@use "@/styles/custom-container.scss";
</style>
