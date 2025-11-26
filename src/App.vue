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
import ImageViewer from '@/components/ImageViewer.vue';
import { onMounted, inject, provide, watch, nextTick } from 'vue';
import ShowLayout from '@/components/show/ShowLayout.vue';
import type { Metadata } from '@/scripts/markdown/Metadata';
import { ref } from 'vue';
import Panzoom from '@panzoom/panzoom';
import resolveTeleport from '@/scripts/markdown/Teleport';
import { MermaidRenderer } from './scripts/MermaidRenderer';

const __CDN_ROOT__ = inject("__CDN_ROOT__") as string;

const image_viewer_assets_root = `${__CDN_ROOT__}viewerjs/dist/`

const darkMode = ref(true);
provide("darkMode", darkMode);

const metadata = ref<Metadata | null>(null);

const mermaidRenderer = new MermaidRenderer({
  js: `${__CDN_ROOT__}mermaid/dist/mermaid.esm.min.mjs`,
  init: {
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
  }
});

const installedInlineMermaidList: HTMLElement[] = []; // inline mermaid containers installed in DOM
function renderMermaid() {
  // remove existing mermaid containers
  installedInlineMermaidList.forEach(container => {
    container.remove();
  });
  installedInlineMermaidList.length = 0; // clear the array
  // inline mermaid rendering
  (document.querySelectorAll("pre:has(> code[mermaid])") as NodeListOf<HTMLElement>).forEach((pre) => {
    pre.style.setProperty("display", "none"); // hide original pre element
    const container = document.createElement("figure");
    container.classList.add("mermaid");
    pre.parentNode?.insertBefore(container, pre.nextSibling);
    installedInlineMermaidList.push(container);
    const codeEl = pre.firstElementChild as HTMLElement;
    codeEl.getAttributeNames().forEach(attr => { // keep all attributes except "mermaid"
      if (attr !== "mermaid") {
        container.setAttribute(attr, codeEl.getAttribute(attr) || "");
      }
    });
    const code = codeEl.textContent || "";
    const caption = codeEl.getAttribute("data-caption") || "";
    mermaidRenderer.render({ container, caption, code });
  });
  // external mermaid rendering
  // <div class="mermaid" data-src="foo.mermaid"></div>
  (document.querySelectorAll("div.mermaid[data-src]") as NodeListOf<HTMLElement>).forEach((div) => {
    const src = div.getAttribute("data-src") || "";
    const caption = div.getAttribute("data-caption") || "";
    fetch(src)
      .then(response => response.text())
      .then(code => {
        mermaidRenderer.render({ container: div, caption, code });
      })
      .catch(err => {
        console.error(`Failed to fetch ${src}.`, err);
      });
  });
}

onMounted(() => {
  const metadataTag = document.getElementById("__metadata__");
  if (metadataTag) {
    const textContent = metadataTag.textContent ? metadataTag.textContent : "{}";
    const mt = JSON.parse(textContent) as Metadata;
    metadata.value = mt;
  }
  nextTick(() => {
    // data-style-* attributes to style
    // e.g., data-style-font-size="16px" => style="font-size: 16px"
    document.querySelectorAll('*').forEach(el => {
      for (const attr of el.attributes) {
        if (attr.name.startsWith('data-style-')) {
          const prop = attr.name.replace('data-style-', '');
          (el as HTMLElement).style.setProperty(prop, attr.value);
        }
      }
    });
    // mnemonic of data-style-width
    document.body.querySelectorAll("[width]").forEach(el => {
      const width = el.getAttribute("width");
      if (width) {
        (el as HTMLElement).style.width = width;
      }
    });
    // mnemonic of data-style-height
    document.body.querySelectorAll("[height]").forEach(el => {
      const height = el.getAttribute("height");
      if (height) {
        (el as HTMLElement).style.height = height;
      }
    });
    // mnemonic of data-style-color
    (document.body.querySelectorAll("[color]") as NodeListOf<HTMLElement>).forEach(el => {
      const color = el.getAttribute("color");
      if (color) {
        el.style.setProperty("color", color);
      }
    });
    resolveTeleport();
    renderMermaid();
  });
});

watch(() => darkMode.value, () => {
  renderMermaid();
});
</script>

<style lang="scss">
@use "@/styles/default.scss";
</style>
