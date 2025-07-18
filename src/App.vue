<template>
  <ImageViewer />
  <ArticleLayout v-if="metadata?.format === 'html'" :metadata="metadata" />
  <SlideLayout v-else-if="metadata?.format === 'revealjs'" :metadata="metadata" />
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
  if (metadata.value.format === "html") {
    document.body.classList.add("Blog");
  } else if (metadata.value.format === "revealjs") {
    document.body.classList.add("Presentation");
  }
}

// @ts-expect-error this plugin provides no type info
import mermaid from "https://cdn.bootcdn.net/ajax/libs/mermaid/11.7.0/mermaid.esm.mjs";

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
@use "@/styles/default.scss";
@use "@/styles/custom-container.scss";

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
