<!-- 幻灯片整体布局 -->
<template>
  <img v-if="metadata.logo" class="slide-logo" :src="metadata.logo" />
  <div class="reveal">
    <div class="slides">
      <TitlePage :metadata="metadata" />
      <RawHTML :html="content_html" />
    </div>
  </div>
  <SlideWidgets :toggle-menu="toggle_menu" />
  <References v-if="references.length > 0" :container-id="'references'" :references="references" />
</template>

<script lang="ts" setup>
import TitlePage from './SlideTitlePage.vue';
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import type { Metadata } from "@/scripts/markdown/Metadata";
// @ts-expect-error this plugin provides no type info
import Reveal from 'reveal.js/dist/reveal.js';
import 'reveal.js/dist/reveal.css';
import { Parser } from '@/scripts/markdown/Parser';
import MathRenderer from '@/scripts/markdown/MathRenderer';
import CodeHighlighter from '@/scripts/markdown/CodeHighlighter';
import RawHTML from '../RawHTML.vue';
import SlideWidgets from './SlideWidgets.vue';
import References from '../RefList.vue';
import LoadScript from '@/scripts/LoadScript';

// 设置全局样式
document.documentElement.style.setProperty('--r-main-font-size', '24px');
document.documentElement.style.setProperty('--main-font-size', 'var(--r-main-font-size)');
document.documentElement.style.setProperty('--background-color', 'white');
document.documentElement.style.setProperty('--text-color', 'black');


const parser = computed(() => {
  return new Parser(props.metadata);
});

const references = ref<Array<{ id: string, html: string }>>([]);

const props = defineProps<{
  metadata: Metadata
}>();

const math_renderer = new MathRenderer({
  inline_indicator: [['$', '$'], ["\\(", "\\)"]],
  block_indicator: [["$$", "$$"], ["\\[", "\\]"]]
});
const code_highlighter = new CodeHighlighter({
  theme: "themes/prism.min.css"
});

const content_html = ref("");

watch(() => props.metadata, mt => {
  parser.value.parse(mt.content);
  content_html.value = parser.value.content;
  references.value = parser.value.references;
}, {
  immediate: true
});

declare global {
  interface Window {
    Reveal: typeof Reveal;
  }
}

function isOverflowing(element: HTMLElement) {
  return element.scrollHeight > element.clientHeight;
}

// 对于章节嵌套的情况，调整级灯片的滚动范围
function update_nested_scroll_range() {
  const current = Reveal.getCurrentSlide() as HTMLElement;
  const parent = current.parentElement;
  if (!parent || parent.tagName !== 'SECTION' || !parent.classList.contains('present')) return;
  console.log(parent.scrollHeight, parent.clientHeight);
  parent.style.overflowY = isOverflowing(parent) ? 'scroll' : 'hidden';
  parent.scrollTop = 0;
}

function on_fullscreen_change() {
  Reveal.layout();
}

const toggle_menu = ref();

const onResize = () => {
  document.body.querySelectorAll(".line-highlight").forEach((_) => {
    const el = _ as HTMLElement;
    el.classList.remove("line-highlight");
    const pre = el.closest("pre");
    if (pre) {
      code_highlighter.highlight(pre);
    }
  });

};

onMounted(() => {
  nextTick(async () => {
    try {
      await LoadScript("/assets/reveal.js-menu/menu.js")
      .then(() => {
        console.log("Reveal.js menu plugin loaded successfully.");
      })
      .catch(err => {
        console.error("Failed to load Reveal.js menu plugin:", err);
      });
      code_highlighter.keep_compatibility_with_rmd();
      await code_highlighter.highlight_all();
      document.addEventListener("resize", onResize);
      await math_renderer.render_all();
      Reveal.initialize({
        // @ts-expect-error RevealMenu is mounted on window
        plugins: [RevealMenu],
        controls: true,
        progress: true,
        history: true,
        center: false,
        slideNumber: true,
        width: "100%",
        height: "100%",
        margin: 0.1,
        menu: {
          side: "left",
          width: "normal",
          markers: true,
          transitions: true,
          openButton: false,
          titleSelector: "h1, h2, h3, h4, h5, h6",
        }
      });
      toggle_menu.value = Reveal.getPlugin("menu").toggle; // RevealJS v4+ 的获取插件方式
      document.addEventListener('fullscreenchange', on_fullscreen_change);
    } catch (error) {
      console.error(error);
    }
  });
});

onUnmounted(() => {
  document.removeEventListener('fullscreenchange', on_fullscreen_change);
  document.removeEventListener("resize", onResize);
});
</script>

<style lang="scss">
.reveal {
  width: 100vw;
  height: 100vh;
}

.reveal>.slides {
  width: 100%;
  height: 100%;
  font-size: var(--main-font-size);
  transition: 0.3s ease-in-out;
}

.reveal>.slides section {
  text-align: left;
}

.slide-logo {
  position: fixed;
  top: 5px;
  right: 5px;
  z-index: 0;
}

.reveal:not(.overview)> // 非概览模式（ESC）下
.slides section:not(.present) * { // 选取非当前可见的幻灯片内的所有元素
  height: 0 !important; // 隐藏非当前幻灯片的内容（将章节中所有元素高度置为 0，这样不会影响切换特效）
}

.reveal>.slides section {
  max-height: 100%;
  overflow: auto; // 允许滚动
}

.reveal>.slides section section {
  overflow: visible; // 对于嵌套的幻灯片，其内容保持可见，此时父级幻灯片可以滚动查看其内容
}

.reveal>.slides h1 {
  font-size: calc(var(--main-font-size) + 16px);
}

.reveal>.slides h2 {
  font-size: calc(var(--main-font-size) + 12px);
}

.reveal>.slides h3 {
  font-size: calc(var(--main-font-size) + 8px);
}

.reveal>.slides h4 {
  font-size: calc(var(--main-font-size) + 4px);
}

.reveal>.slides h5 {
  font-size: calc(var(--main-font-size) + 0px);
}

.reveal>.slides h6 {
  font-size: calc(var(--main-font-size) + 0px);
}

.reveal>.slides p,
.reveal>.slides ul,
.reveal>.slides li {
  font-size: calc(var(--main-font-size));
}

.center {
  text-align: center;
}

.left {
  text-align: left;
}

.center {
  text-align: center;
}

.right {
  text-align: right;
}

.reveal>.slides div:has(>blockquote) {
  border: none;
  display: block;
  background-color: gray;
  padding-top: 1em;
  padding-bottom: 1em;
  border-radius: 5px;
}

.reveal>.slides table {
  margin-left: auto;
  margin-right: auto;
  table-layout: auto;
  width: auto;
}

.reveal>.slides figure {
  display: block;
  max-width: 100%;
}

.reveal>.slides img {
  display: inline;
  max-width: 100%;
}

.reveal>.slides th,
.reveal>.slides td {
  padding: 12px 15px;
  border: 1px solid #ddd;
}

.reveal>.slides th {
  font-weight: bold;
}

.reveal>.slides tr:nth-child(0) {
  background-color: gray;
}

.reveal>.slides a {
  color: #1E90FF;
  text-decoration: underline;
}

</style>
