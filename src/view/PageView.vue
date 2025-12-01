<template>
  <teleport v-if="metadata?.favicon" to="head">
    <link rel="icon" type="image/x-icon" :href="metadata.favicon" />
  </teleport>
  <teleport v-if="metadata?.title" to="head">
    <title>{{ metadata.title }}</title>
  </teleport>
  <BlogLayout v-if="metadata?.format === 'html'" :metadata="metadata" @mounted="mounted = true" />
  <ShowLayout v-else-if="metadata?.format === 'revealjs'" :metadata="metadata" @mounted="mounted = true" />
  <ImageViewer v-if="cdnRoot" :cdn-root="cdnRoot" :run="mounted" />
  <MermaidRenderer v-if="cdnRoot" :cdn-root="cdnRoot" :theme="darkMode ? 'dark' : 'default'" :run="mounted" />
  <MathRenderer v-if="cdnRoot" :cdn-root="cdnRoot" :run="mounted" />
  <CodeHighlighter v-if="cdnRoot" :cdn-root="cdnRoot" :theme="darkMode ? 'prism-twilight' : 'prism-default'" :run="mounted" />
</template>

<script lang="ts" setup>
import BlogLayout from '@/components/blog/BlogLayout.vue';
import ImageViewer from '@/components/ImageViewer.vue';
import { provide, watch, nextTick, computed } from 'vue';
import ShowLayout from '@/components/show/ShowLayout.vue';
import type { Metadata } from '@/scripts/markdown/Metadata';
import { ref } from 'vue';
import resolveTeleport from '@/scripts/markdown/Teleport';
import MermaidRenderer from '@/components/MermaidRenderer.vue';
import MathRenderer from '@/components/MathRenderer.vue';
import CodeHighlighter from '@/components/CodeHighlighter.vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const metadata = ref<Metadata | null>(null);
const cdnRoot = computed(() => {
  if (!metadata.value?.cdn) {
    return null;
  }
  return metadata.value?.cdn.endsWith("/") ? metadata.value.cdn : metadata.value?.cdn + "/" ;
});

const mounted = ref(false); // 加载完成标识，即 Markdown 已解析并挂载到 DOM
watch(() => route.params.documentPath, async (newDocumentPath) => {
  if (newDocumentPath) {
    const metadataUrl = (newDocumentPath as string) + ".metadata";
    mounted.value = false;
    try {
      const res = await fetch(`/${metadataUrl}`);
      if (res.ok) {
        const mt = await res.json() as Metadata;
        metadata.value = mt;
        console.log(`Loaded metadata from ${metadataUrl}`, mt);
      } else {
        console.error(`Failed to fetch metadata from ${metadataUrl}: ${res.status} ${res.statusText}`);
      }
    } catch (error) {
      console.error(`Error fetching metadata from ${metadataUrl}:`, error);
    }
  }
});

const darkMode = ref(true);
provide("darkMode", darkMode);

function propertyHandler() {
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
    resolveTeleport();
  });
};

watch(mounted, newVal => {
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
