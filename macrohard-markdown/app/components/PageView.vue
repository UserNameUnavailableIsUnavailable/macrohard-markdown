<template>
  <teleport v-if="metadata?.favicon" to="head">
    <link rel="icon" type="image/x-icon" :href="metadata.favicon" />
  </teleport>
  <BlogLayout v-if="metadata?.format === 'html'" :metadata="metadata" @loaded="Loaded = true" />
  <ShowLayout v-else-if="metadata?.format === 'revealjs'" :metadata="metadata" @loaded="Loaded = true" />
  <ClientOnly>
    <!-- <MermaidRenderer v-if="cdnRoot" :cdn-root="cdnRoot" :theme="isDark ? 'dark' : 'default'" :run="Loaded ?? false" /> -->
    <MathRenderer v-if="cdnRoot" :cdn-root="cdnRoot" :run="Loaded ?? false" />
  </ClientOnly>
</template>

<script lang="ts" setup>
import BlogLayout from '@/components/blog/BlogLayout.vue';
import installImageViewer from './ImageViewer';
import { provide, watch, nextTick, computed } from 'vue';
import ShowLayout from '@/components/show/ShowLayout.vue';
import type { Metadata } from '@/scripts/markdown/types';
import { ref } from 'vue';
import resolveTeleport from '@/scripts/markdown/Teleport';
// import MermaidRenderer from '@/components/MermaidRenderer.vue';
import MathRenderer from '@/components/MathRenderer.vue';
import MakeTable from '@/scripts/MakeTable';
import { useDark } from '@vueuse/core';
import installCodeHighlighter from './CodeHighlighter';

const props = defineProps<{
  metadata: Metadata;
}>();

const Loaded = inject<Ref<boolean>>("Loaded", ref(false)); // whether the app is fully loaded, injected from app.vue

const cdnRoot = computed(() => {
  if (!props.metadata?.cdn) {
    return "/";
  }
  return props.metadata?.cdn.endsWith("/") ? props.metadata.cdn : props.metadata?.cdn + "/" ;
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
  if (import.meta.server) {
    return; // This handler runs only on the client side
  }
  // <pre><code data-html></code></pre>
  document.body.querySelectorAll("pre > code[data-html]").forEach(el => {
    const htmlContent = el.textContent || "";
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = htmlContent;
    const fragment = document.createDocumentFragment();
    Array.from(tempDiv.childNodes).forEach(node => {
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

if (import.meta.client) {
  installImageViewer({
    runnable: Loaded,
    cdnRoot: cdnRoot.value,
    element: document.body
  }); // initialize image viewer on the client side
  installCodeHighlighter({
    runnable: Loaded,
    theme: computed(() => isDark.value ? 'prism-twilight' : 'prism-default'),
    cdnRoot: cdnRoot.value
  });
}
</script>

<style lang="scss">
@use "@/styles/default.scss";
</style>
