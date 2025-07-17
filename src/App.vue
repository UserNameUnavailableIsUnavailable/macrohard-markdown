<template>
  <ImageViewer />
  <ArticleLayout v-if="metadata?.format==='html'" :metadata="metadata" />
  <SlideLayout v-else-if="metadata?.format==='revealjs'" :metadata="metadata" />
</template>

<script lang="ts" setup>
import ArticleLayout from '@/components/blog/ArticleLayout.vue';
import ImageViewer from './components/ImageViewer.vue';
import { onMounted, onUpdated, ref } from 'vue';
import SlideLayout from './components/presentation/SlideLayout.vue';
import type { Metadata } from './scripts/markdown/Metadata';

const metadata = ref<Metadata>();

const metadata_tag = document.getElementById("__metadata__");
if (metadata_tag) {
  const text_content = metadata_tag.textContent ? metadata_tag.textContent : "{}";
  metadata.value = JSON.parse(text_content) as Metadata;
}

// @ts-expect-error this plugin provides no type info
import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@11.7.0/dist/mermaid.esm.min.mjs";

mermaid.initialize({
  startOnLoad: true,
  theme: 'default',
  flowchart: {
    useMaxWidth: true,
    htmlLabels: true
  },
  securityLevel: 'loose'
});

onMounted(() => {
  document.querySelectorAll("pre:has(> code[mermaid])").forEach((block) => {
    const codeEl = block.firstElementChild as HTMLElement;
    const container = document.createElement("div");
    codeEl.getAttributeNames().forEach(attr => { // 保留所有属性
      if (attr !== "mermaid") { // 忽略 mermaid 属性
        container.setAttribute(attr, codeEl.getAttribute(attr) || "");
      }
    });
    const code = codeEl.textContent || "";
    container.className = "mermaid";
    container.innerHTML = code;
    block.replaceWith(container);
  });
  mermaid.init(undefined, document.querySelectorAll(".mermaid"));
});

onUpdated(() => {
  // Initialize Mermaid diagrams
  document.body.querySelectorAll("[width]").forEach(e => {
    const width = e.getAttribute("width");
    if (width) {
        (e as HTMLElement).style.setProperty("width", width);
    }
  });
  document.body.querySelectorAll("[height]").forEach(e => {
    const height = e.getAttribute("height");
    if (height) {
      (e as HTMLElement).style.setProperty("height", height);
    }
  });
});

</script>

<style lang="scss">
@use "@/styles/CustomContainer.scss";

@font-face {
  font-family: "code";
  src: url("/fonts/CascadiaCode.woff2");
}

:not(pre)>code[class*=language-],
// 内联代码
pre[class*=language-]>code[class*=language-] {
  // 代码块
  color: inherit;
  font-family: "code", sans-serif;
  font-variant-ligatures: common-ligatures discretionary-ligatures historical-ligatures contextual; // 启用所有连字特性
}
</style>
