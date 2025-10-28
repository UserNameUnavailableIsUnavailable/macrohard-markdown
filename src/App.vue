<template>
  <Teleport v-if="metadata?.favicon" to="head">
    <link rel="icon" type="image/x-icon" :href="metadata.favicon" />
  </Teleport>
  <ImageViewer :assets-root="image_viewer_assets_root" />
  <BlogLayout v-if="metadata?.format === 'html'" :metadata="metadata" />
  <ShowLayout v-else-if="metadata?.format === 'revealjs'" :metadata="metadata" />
</template>

<script lang="ts" setup>
import BlogLayout from '@/components/blog/BlogLayout.vue';
import ImageViewer from './components/ImageViewer.vue';
import { onMounted, computed, inject, provide, watch } from 'vue';
import ShowLayout from './components/show/ShowLayout.vue';
import type { Metadata } from './scripts/markdown/Metadata';
import { ref } from 'vue';

const __CDN_ROOT__ = inject("__CDN_ROOT__") as string;

const image_viewer_assets_root = `${__CDN_ROOT__}viewerjs/dist/`

const darkMode = ref(true);
provide("darkMode", darkMode);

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

const mermaidContainers: HTMLElement[] = [];

function renderMermaid() {
  import(
    /* @vite-ignore */
    `${__CDN_ROOT__}mermaid/dist/mermaid.esm.min.mjs`
  ).then((m) => {
    const mermaid = m.default;
    mermaid.initialize({
      startOnLoad: false,
      theme: darkMode.value ? "dark" : "default",
      flowchart: {
        useMaxWidth: true,
        htmlLabels: true
      },
      themeVariables: {
        fontSize: "var(--main-font-size)"
      },
      securityLevel: "loose", // 允许使用外部资源
    });
    if (mermaidContainers.length > 0) {
      // remove all existing mermaid containers
      mermaidContainers.forEach(container => {
        container.remove(); // remove from DOM
      });
      mermaidContainers.length = 0; // clear the array
    }
    (document.querySelectorAll("pre:has(> code[mermaid])") as NodeListOf<HTMLElement>).forEach((pre) => {
      pre.style.setProperty("display", "none"); // hide original pre element
      // <pre><code mermaid>...</code></pre>
      // create a new container for mermaid diagram next to pre
      // <div class="mermaid">...</div>
      const mermaidContainer = document.createElement("div");
      mermaidContainer.classList.add("mermaid");
      pre.parentNode?.insertBefore(mermaidContainer, pre.nextSibling);
      mermaidContainers.push(mermaidContainer); // keep track of created containers, so we can remove them when re-rendering
      const codeEl = pre.firstElementChild as HTMLElement;
      codeEl.getAttributeNames().forEach(attr => { // keep all attributes except "mermaid"
        if (attr !== "mermaid") {
          mermaidContainer.setAttribute(attr, codeEl.getAttribute(attr) || "");
        }
      });
      const code = codeEl.textContent || "";
      const uniqueId = 'mermaid-' + Date.now();
      mermaid.render(uniqueId, code).then(({ svg }: { svg: string }) => {
        mermaidContainer.innerHTML = svg; // insert rendered svg
      });
    });
  });
}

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
  (document.body.querySelectorAll("[color]") as NodeListOf<HTMLElement>).forEach(el => {
    const color = el.getAttribute("color");
    if (color) {
      el.style.setProperty("color", color);
    }
  });
  renderMermaid();
});

watch(() => darkMode.value, () => {
  renderMermaid();
});
</script>

<style lang="scss">
@use "@/styles/default.scss";
</style>
