<!-- 文章内容 -->
<template>
  <div v-html="content_html"></div>
</template>

<script lang="ts" setup>
import { watch, ref, nextTick, inject } from 'vue';
import AsyncMathRenderer from '@/scripts/markdown/AsyncMathRenderer';
import CodeHighlighter from '@/scripts/markdown/CodeHighlighter';

const __CDN_ROOT__ = inject("__CDN_ROOT__") as string;

const math_renderer = new AsyncMathRenderer({
  url: `${__CDN_ROOT__}mathjax/es5/tex-chtml-full.js`,
  inline_indicator: [['$', '$'], ["\\(", "\\)"]],
  block_indicator: [["$$", "$$"], ["\\[", "\\]"]]
});
const code_highlighter = new CodeHighlighter({
  assetsRoot: `${__CDN_ROOT__}prismjs/`
});

const props = defineProps<{
  html: string,
}>();
const content_html = ref("");
watch(() => props.html, (html) => {
  content_html.value = html;
  nextTick(() => {
    math_renderer.render_all();
    code_highlighter.keep_compatibility_with_rmd();
    code_highlighter.highlight_all();
  });
}, { immediate: true });
</script>
