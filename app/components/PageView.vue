<template>
  <BlogLayout v-if="metadata?.format === 'html'" :metadata="metadata" @update:ready="ready = $event" />
  <ShowLayout v-else-if="metadata?.format === 'revealjs'" :metadata="metadata" @update:ready="ready = $event" />
</template>

<script lang="ts" setup>
import BlogLayout from '@/components/blog/BlogLayout.vue';
import { provide, watch, computed } from 'vue';
import ShowLayout from '@/components/show/ShowLayout.vue';
import type { Metadata } from '@/assets/scripts/markdown/types';
import resolveTeleport from '@/assets/scripts/markdown/Teleport';
import MakeTable from '@/assets/scripts/MakeTable';
import { createApp } from 'vue';
import TabsetPanel from '@/components/panel/TabsetPanel.vue';
import { useDark } from '@vueuse/core';
import CodeHighlighter from '@/assets/scripts/PrismCodeHighlighter';
import ImageViewer from '@/assets/scripts/ImageViewer';
import MathJaxRenderer from '@/assets/scripts/MathJax';
import MermaidRenderer from '~/assets/scripts/Mermaid';

const props = defineProps<{
  metadata: Metadata;
}>();

useHead(() => ({
  link: props.metadata?.favicon
    ? [{ rel: 'icon', type: 'image/x-icon', href: props.metadata.favicon }]
    : [],
  style: props.metadata?.['font-size']
    ? [{ innerHTML: `:root { --main-font-size: ${props.metadata['font-size']}; }` }]
    : []
}));

const cdnBase = computed(() => {
  if (!props.metadata?.cdn) {
    return "/";
  }
  return props.metadata?.cdn.endsWith("/") ? props.metadata.cdn : props.metadata?.cdn + "/" ;
});

const ready = ref(false);

// query system preferred color scheme
// const theme = window?.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light';
const theme = useCookie<"dark" | "light">("theme", { default: () => "dark" });

const isDark = useDark({
  initialValue: theme,
  selector: "body",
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
    document.body.querySelectorAll(".panel-tabset").forEach(panelEl => {
      const app = createApp(TabsetPanel, { panelEl });
      const container = document.createElement("div");
      panelEl.replaceWith(container);
      app.mount(container);
    });
};

onMounted(() => {
  const imageViewer = new ImageViewer({
    cdnBase: `${cdnBase.value}`
  });
  // reveal.js applies CSS transform:scale() to slides, which MathJax doesn't
  // account for when computing its inline font-size%. Use a higher scale for
  // revealjs so the math remains readable after reveal's transform shrinks it.
  const mathJaxRenderer = new MathJaxRenderer({
    cdnBase: `${cdnBase.value}`,
    inlineIndicator: [["$", "$"], ["\\(", "\\)"]],
    blockIndicator: [["$$", "$$"], ["\\[", "\\]"]],
    processEscapes: true,
    scale: 1.5
  });
  const codeHighlighter = new CodeHighlighter({
    cdnBase: `${cdnBase.value}`,
    theme: isDark.value ? 'prism-twilight' : 'prism-default'
  });
  const mermaidRenderer = new MermaidRenderer({
    cdnBase: cdnBase.value,
    theme: isDark.value ? "dark" : "default"
  });
  // flush: 'post' guarantees this runs after Vue has committed the DOM update
  // for this metadata change — no nextTick or setTimeout needed.
  // For revealjs, typeset is triggered by @update:ready from ShowLayout instead,
  // because reveal finishes layout after initialize() resolves.
  watch(() => ready.value, async (newReady) => {
    if (newReady) {
      propertyHandler();
      await mermaidRenderer.renderAll();
      await mathJaxRenderer.typeset();
      codeHighlighter.keepCompatibilityWithRmd();
      await codeHighlighter.highlightAll();
      await imageViewer.install(document.body);
    }
  }, { flush: 'post' });

  watch(isDark, async (newIsDark) => {
    codeHighlighter.setTheme(newIsDark ? 'prism-twilight' : 'prism-default');
    await mermaidRenderer.setTheme(newIsDark ? "dark" : "light");
    await mermaidRenderer.renderAll()
  });
});
</script>
