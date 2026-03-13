<template>
  <teleport v-if="metadata?.favicon" to="head">
    <link rel="icon" type="image/x-icon" :href="metadata.favicon" />
  </teleport>
  <BlogLayout v-if="metadata?.format === 'html'" :metadata="metadata" @loaded="Loaded = true" />
  <ShowLayout v-else-if="metadata?.format === 'revealjs'" :metadata="metadata" @loaded="Loaded = true" />
  <ImageViewer v-if="cdnRoot" :cdn-root="cdnRoot" :run="Loaded ?? false" />
  <MermaidRenderer v-if="cdnRoot" :cdn-root="cdnRoot" :theme="isDark ? 'dark' : 'default'" :run="Loaded ?? false" />
  <MathRenderer v-if="cdnRoot" :cdn-root="cdnRoot" :run="Loaded ?? false" />
  <CodeHighlighter v-if="cdnRoot" :cdn-root="cdnRoot" :theme="isDark ? 'prism-twilight' : 'prism-default'" :run="Loaded ?? false" />
</template>

<script lang="ts" setup>
import BlogLayout from '@/components/blog/BlogLayout.vue';
import ImageViewer from '@/components/ImageViewer.vue';
import { provide, watch, nextTick, computed, inject } from 'vue';
import ShowLayout from '@/components/show/ShowLayout.vue';
import type { Metadata } from '@/scripts/markdown/Metadata';
import { ref, type Ref } from 'vue';
import resolveTeleport from '@/scripts/markdown/Teleport';
import MermaidRenderer from '@/components/MermaidRenderer.vue';
import MathRenderer from '@/components/MathRenderer.vue';
import CodeHighlighter from '@/components/CodeHighlighter.vue';
import MakeTable from '@/scripts/MakeTable';
import { useRoute } from 'vue-router';
import { useDark } from '@vueuse/core';

const Loaded = inject("Loaded") as Ref<boolean>; // whether the app's content is fully loaded

const route = useRoute();
const metadata = ref<Metadata | null>(null);
const cdnRoot = computed(() => {
  if (!metadata.value?.cdn) {
    return null;
  }
  return metadata.value?.cdn.endsWith("/") ? metadata.value.cdn : metadata.value?.cdn + "/" ;
});

watch(() => route.params.documentPath, async (newDocumentPath) => {
  if (newDocumentPath) {
    const metadataUrl = (newDocumentPath as string) + ".metadata";
    if (Loaded.value) {
      Loaded.value = false;
    }
    try {
      const res = await fetch(`/${metadataUrl}`);
      if (res.ok) {
        const mt = await res.json() as Metadata;
        metadata.value = mt;
      } else {
        alert(`Failed to load metadata for ${newDocumentPath}: ${res.status} ${res.statusText}`);
      }
    } catch (error) {
      console.error(`Error fetching metadata from ${metadataUrl}:`, error);
    }
  }
});

// query system preferred color scheme
const theme = window?.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light';

const isDark = useDark({
  initialValue: theme,
  selector: "html",
  attribute: "class",
  valueDark: "dark",
  valueLight: "light"
});
provide("isDark", isDark);

function propertyHandler() {
  // <pre><code data-html></code></pre>
  document.body.querySelectorAll("pre > code[data-html]").forEach(el => {
    const htmlContent = el.textContent || "";
    const domParser = new DOMParser();
    const doc = domParser.parseFromString(htmlContent, 'text/html');
    const fragment = document.createDocumentFragment();
    Array.from(doc.body.childNodes).forEach(node => {
      fragment.appendChild(node);
    });
    const preElement = el.parentElement as HTMLPreElement;
    preElement.replaceWith(fragment);
  });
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
  // make table
  MakeTable(document.body);
  resolveTeleport();
};

watch(() => Loaded?.value, newVal => {
  if (newVal) {
    nextTick(() => {
      propertyHandler();
    });
  }
});
</script>

<style lang="scss">
@use "@/styles/default.scss";
</style>
