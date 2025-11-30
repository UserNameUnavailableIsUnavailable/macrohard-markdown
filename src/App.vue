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
import { onMounted, inject, provide, watch, nextTick, computed } from 'vue';
import ShowLayout from '@/components/show/ShowLayout.vue';
import type { Metadata } from '@/scripts/markdown/Metadata';
import { ref } from 'vue';
import resolveTeleport from '@/scripts/markdown/Teleport';
import { MermaidRenderer } from './scripts/MermaidRenderer';
import { Parser } from './scripts/markdown/Parser';

const __CDN_ROOT__ = inject("__CDN_ROOT__") as string;

const image_viewer_assets_root = `${__CDN_ROOT__}viewerjs/dist/`

const darkMode = ref(true);
provide("darkMode", darkMode);

const metadata = ref<Metadata | null>(null);

const parser = computed(() => {
  return new Parser(metadata.value || {} as Metadata);
});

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

const installedMermaidImages: HTMLElement[] = []; // inline mermaid containers installed in DOM
function renderMermaid() {
  // remove existing mermaid containers
  installedMermaidImages.forEach(container => {
    container.remove();
  });
  installedMermaidImages.length = 0; // clear the array
  // inline mermaid rendering
  (document.querySelectorAll("pre:has(> code[mermaid])") as NodeListOf<HTMLElement>).forEach((pre) => {
    pre.style.setProperty("display", "none"); // hide original pre element
    const codeEl = pre.firstElementChild as HTMLElement;
    const overrideImageId = codeEl.getAttribute("data-override-image"); // the rendered svg will replace the image with this id
    let image: HTMLImageElement | null = null;
    if (overrideImageId) {
      image = document.getElementById(overrideImageId) as HTMLImageElement;
      if (!image) {
        console.warn(`Mermaid override image with id "${overrideImageId}" not found.`);
      }
    }
    if (!image) {
      const figure = document.createElement("figure");
      pre.parentNode?.insertBefore(figure, pre.nextSibling); // insert after the pre element
      image = document.createElement("img");
      figure.appendChild(image);
      for (const attr of codeEl.attributes) {
        if (attr.value) {
          figure.setAttribute(attr.name, attr.value);
          image.setAttribute(attr.name, attr.value);
        }
      }
      image.setAttribute("data-viewable", "");
      image.alt = "Mermaid diagram";
      installedMermaidImages.push(image);
    }
    const code = codeEl.textContent || "";
    mermaidRenderer.render(image, code)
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
        (el as HTMLElement).style.setProperty("width", width);
      }
    });
    // mnemonic of data-style-height
    document.body.querySelectorAll("[height]").forEach(el => {
      const height = el.getAttribute("height");
      if (height) {
        (el as HTMLElement).style.setProperty("height", height);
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
