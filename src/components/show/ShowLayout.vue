<template>
  <!-- The brand of the presentation. -->
  <div class="container" ref="container">
    <img v-if="metadata.revealjs?.brand" class="slide-brand" :src="metadata.revealjs.brand" />
    <!-- Some useful slide widgets, e.g., changing font size. -->
    <SlideWidgets :toggle-menu="toggle_menu" :toggle-help="toggle_help" :toggle-overview="toggle_overview"
      :toggle-chalkboard="toggle_chalkboard" :toggle-notes-canvas="toggle_notes_canvas" />
    <div class="reveal">
      <div class="slides" ref="slides">
        <!-- The title page, containing the presentation title, authors, and other info. -->
        <TitlePage :metadata="metadata" />
        <!-- The main content of the presentation. -->
        <RawHTML :html="content_html" />
      </div>
    </div>
  </div>
  <!--
    The reference list.
    If bibliography-location is defined, then references are placed there;
    otherwise, references are placed in a hidden div, but the user can still check references by hovering on reference links.
  -->
  <div v-if="!metadata['bibliography-location'] && references && mounted" v-show="false" v-html="references"></div>
  <Teleport style="overflow: visible; max-height: none;"
    v-if="metadata?.['bibliography-location'] && references && mounted" :to="`#${metadata['bibliography-location']}`">
    <!-- Since a container is already present, we can use RawHTML so as not to introduce a dummy container. -->
    <RawHTML :html="references" />
  </Teleport>
  <!-- Note that footnotes are hidden by default, unless explicitly move them to a container by setting `bibliography-location`, so as not to affect the layout. -->
</template>

<script lang="ts" setup>
const props = defineProps<{
  metadata: Metadata
}>();

import TitlePage from './ShowTitlePage.vue';
import { computed, inject, nextTick, onMounted, onUnmounted, ref, watch, type Ref } from "vue";
import type { Metadata } from "@/scripts/markdown/Metadata";
// @ts-expect-error this plugin provides no type info
import Reveal from 'reveal.js/dist/reveal.js';
import 'reveal.js/dist/reveal.css';
import { Parser } from '@/scripts/markdown/Parser';
import AsyncMathRenderer from '@/scripts/markdown/AsyncMathRenderer';
import CodeHighlighter from '@/scripts/markdown/CodeHighlighter';
import RawHTML from '../RawHTML.vue';
import SlideWidgets from './ShowWidgets.vue';
import { LoadScript, LoadCSS } from '@/scripts/Load';
import tippy from 'tippy.js';
import 'tippy.js/themes/light-border.css';

// global styles, see @/styles/default.scss
document.documentElement.style.setProperty('--r-main-font-size', '20px');
document.documentElement.style.setProperty('--main-font-size', 'var(--r-main-font-size)');
document.documentElement.style.setProperty('--background-color', 'white');
document.documentElement.style.setProperty('--text-color', 'black');

const parser = computed(() => {
  return new Parser(props.metadata);
}); // Markdown Parser for RevealJS
const dom_parser = new DOMParser();

const mounted = ref(false);
const references = ref("");
const __CDN_ROOT__ = inject("__CDN_ROOT__") as string;
const darkMode = inject<Ref<boolean>>("darkMode");

if (darkMode) {
  darkMode.value = false; // light theme for presentation
}

const math_renderer = new AsyncMathRenderer({
  url: `${__CDN_ROOT__}mathjax/es5/tex-chtml-full.js`,
  inline_indicator: [['$', '$'], ["\\(", "\\)"]],
  block_indicator: [["$$", "$$"], ["\\[", "\\]"]]
});
const code_highlighter = new CodeHighlighter({
  theme: "themes/prism.min.css",
  assetsRoot: `${__CDN_ROOT__}prismjs/`
});

const content_html = ref("");

const container = ref<HTMLDivElement>();
const slides = ref<HTMLDivElement>();

watch(() => props.metadata, mt => {
  parser.value.parse(mt.content);
  content_html.value = parser.value.content;
  references.value = parser.value.references.map(ref => {
    const doc = dom_parser.parseFromString(ref.html, 'text/html');
    const csl_entry = doc.body.firstChild as HTMLDivElement;
    csl_entry.id = `ref-${ref.id}`;
    return csl_entry.outerHTML;
  }).join(""); // update references
  if (props.metadata["bibliography-location"]) {
    nextTick(() => { // if bibliography-location is defined, then all citations link to that location
      document.body.querySelectorAll("a.citation").forEach(el => {
        const a = el as HTMLAnchorElement;
        a.setAttribute("href", `#${props.metadata['bibliography-location']}`);
      });
    });
  }
}, {
  immediate: true
});

// re-layout the slides when the window is fullscreened
function relayout() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  console.log(`Adjusting slide layout to ${width}x${height}`);
  Reveal.configure({
    width: width,
    height: height
  });
  Reveal.layout();
}

// Adjust the code block on font size change
function adjust_code_block_on_font_size_change() {
  document.body.querySelectorAll(".line-highlight").forEach((_) => {
    const el = _ as HTMLElement;
    el.classList.remove("line-highlight");
    const pre = el.closest("pre");
    if (pre) {
      code_highlighter.highlight(pre);
    }
  });
};

const toggle_menu = ref(); // The togglable menu
const toggle_chalkboard = ref();
const toggle_notes_canvas = ref();
const toggle_help = ref();
const toggle_overview = ref();

onMounted(() => {
  mounted.value = true;
  const fl = document.querySelector(".footnote-list") as HTMLElement | null;
  // If footnotes-location is defined, move footnotes to that location
  if (props.metadata["footnotes-location"] && fl) {
    const container = document.getElementById(props.metadata["footnotes-location"]);
    if (container) {
      container.appendChild(fl);
      fl.style.setProperty("display", "block"); // show footnotes
    } else {
      fl.style.setProperty("display", "none"); // hide footnotes
      console.warn(`Footnote container with Id "${props.metadata["footnotes-location"]}" not found.`);
    }
  } else {
    fl?.style.setProperty("display", "none"); // hide footnotes by default
  }

  // Get all parent sections
  const parent_sections = Array.from(document.querySelectorAll("section"))
    .filter(section => section.querySelector("section"));
  parent_sections.forEach(section => {
    const subsections = Array.from(section.querySelectorAll("section"));
    // for subsections containing "inline" attributes, merge all its children to its previous sibling
    if (subsections.length > 0) {
      let prev = subsections[0];
      const heading = prev.querySelector("h3");
      if (heading?.hasAttribute("inline")) {
        heading.removeAttribute("inline");
      }
      let i = 1;
      while (i < subsections.length) {
        const curr = subsections[i];
        const heading = curr.querySelector("h3");
        if (heading?.hasAttribute("inline")) {
          heading.removeAttribute("inline");
          while (curr.firstChild) { // merge all children to previous sibling
            prev.appendChild(curr.firstChild);
          }
          curr.remove();
        } else {
          prev = curr;
        }
        i++;
      }
    }
  });

  tippy("a.footnote-ref", {
    appendTo: document.body,
    theme: 'light-border',
    allowHTML: true,
    maxWidth: 500,
    interactive: true,
    onShow(instance) {
      const href = instance.reference.getAttribute('href');
      let content = "No footnote content available.";
      if (href) {
        const id = href.replace(/^#/, '');
        const footnote = document.getElementById(id);
        if (
          footnote
        ) {
          content = footnote.innerHTML;
        }
      }
      instance.setContent(content);
    }
  });
  tippy('a.citation', { // preview references by hovering on citation links
    appendTo: document.body,
    onShow(instance) {
      const cites = instance.reference.getAttribute('data-cites');
      if (cites) {
        const ids = cites.split(' ');
        const entries = ids.map(id => document.getElementById(`ref-${id}`));
        const items = new Array<string>();
        for (const entry of entries) {
          if (entry) {
            items.push(entry.outerHTML);
          }
        }
        instance.setContent(items.join(''));
      } else {
        instance.setContent('No references found.');
      }
    },
    allowHTML: true,
    interactive: true,
    theme: 'light-border',
    placement: "bottom",
  });
  nextTick(async () => {
    try {
      await LoadScript("https://www.macrohard.fun/assets/node_modules/reveal.js-menu/menu.js")
        .then(() => {
          console.log("Reveal.js menu plugin loaded successfully.");
        })
        .catch(err => {
          console.error("Failed to load Reveal.js menu plugin:", err);
        });
      code_highlighter.keep_compatibility_with_rmd();
      await code_highlighter.highlight_all();
      document.addEventListener("resize", adjust_code_block_on_font_size_change);
      await math_renderer.render_all();
      await LoadScript("https://www.macrohard.fun/assets/node_modules/@fortawesome/fontawesome-free/js/all.min.js");
      await LoadCSS("https://www.macrohard.fun/assets/node_modules/@fortawesome/fontawesome-free/css/all.min.css");
      await LoadScript("https://www.macrohard.fun/assets/node_modules/reveal.js-plugins/chalkboard/plugin.js")
        .then(() => {
          console.log("Reveal.js chalkboard plugin loaded successfully.");
        })
        .catch(err => {
          console.error("Failed to load Reveal.js chalkboard plugin:", err);
        });
      await LoadCSS("https://www.macrohard.fun/assets/node_modules/reveal.js-plugins/chalkboard/style.css");
      Reveal.initialize({
        // @ts-expect-error RevealMenu is mounted on window
        plugins: [RevealMenu, RevealChalkboard],
        controls: true,
        progress: true,
        history: true,
        center: false,
        slideNumber: true,
        width: window.innerWidth,
        height: window.innerHeight,
        margin: 0,
        padding: 0,
        menu: {
          side: "left",
          width: "normal",
          markers: true,
          transitions: true,
          openButton: false,
          titleSelector: "h1, h2, h3, h4, h5, h6",
        },
      });
      toggle_menu.value = Reveal.getPlugin("menu").toggle; // RevealJS v4+ way of retrieving a plugin
      // @ts-expect-error RevealChalkboard is mounted on window
      toggle_chalkboard.value = RevealChalkboard.toggleChalkboard;
      // @ts-expect-error RevealChalkboard is mounted on window
      toggle_notes_canvas.value = RevealChalkboard.toggleNotesCanvas;
      toggle_help.value = Reveal.toggleHelp;
      toggle_overview.value = Reveal.toggleOverview;
      document.addEventListener('resize', relayout);
    } catch (error) {
      console.error(error);
    }
  });
});

onUnmounted(() => {
  document.removeEventListener('resize', relayout);
  document.removeEventListener("resize", adjust_code_block_on_font_size_change);
});
</script>

<style lang="scss">
.container {
  --widget-size: 65px;
  position: absolute;
  top: 0;
  left: 0;
  z-index: 0;
  width: 100vw;
  height: 100vh;
}

.reveal {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 0;
  width: 100%;
  height: 100%;
}

.reveal .slides {
  position: relative;
  font-size: var(--main-font-size);
  line-height: 1.5rem;
}

.reveal .slides section {
  overflow: auto; // 允许滚动
  text-align: left;
  max-width: calc(100% - var(--widget-size) - 10px);
  max-height: calc(100% - var(--widget-size));
  padding-top: 0;
  padding-left: var(--widget-size);
  padding-right: 6px;
  padding-bottom: var(--widget-size);
}

.reveal .slides section section {
  overflow: visible; // 对于嵌套的幻灯片，其内容保持可见，此时父级幻灯片可以滚动查看其内容
  padding: 0;
}

.slide-brand {
  position: absolute;
  top: 0px;
  right: 0px;
  padding-top: 0.5rem;
  padding-right: 2rem;
  height: 4rem;
  z-index: 0;
}

.reveal .slides section.present.stack { // 在嵌套幻灯片中，允许与当前可见的父级 section 内容允许交互
  pointer-events: auto;
}

.reveal:not(.overview)> // 非概览模式（ESC）下
.slides section:not(.present) * { // 不可见的幻灯片内的所有子元素
  display: none;
  // height: 0 !important; // 隐藏非当前幻灯片的内容（将章节中所有元素高度置为 0，这样不会影响切换特效）
  pointer-events: none; // 禁用非当前幻灯片的所有元素的鼠标事件
}

.reveal .progress {
  height: 0.4em;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
}

// 进度条颜色
.reveal .progress span {
  background-color: #006eff;
  box-shadow: 0 0 5px rgba(0, 0, 0, 0.3);
}

.reveal .slides h1 {
  font-size: calc(var(--main-font-size) + 16px);
  background-color: skyblue;
  padding: 1em 1em 1em 1em;
  border-radius: 1em;
}

.reveal .slides h2 {
  font-size: calc(var(--main-font-size) + 12px);
  width: 75%;
  background-image: linear-gradient(to right, rgb(64, 64, 255), white);
  margin-block: 0;
  padding: 0.75em 0 0.75em 0.5em;
}

.reveal .slides h3 {
  font-size: calc(var(--main-font-size) + 8px);
  padding-left: 0.5em;
}

.reveal .slides h4 {
  font-size: calc(var(--main-font-size) + 4px);
  padding-left: 0.5em;
}

.reveal .slides h5 {
  font-size: calc(var(--main-font-size) + 0px);
  padding-left: 0.5em;
}

.reveal .slides h6 {
  font-size: calc(var(--main-font-size) + 0px);
  padding-left: 0.5em;
}

.reveal .slides h1::selection,
.reveal .slides h2::selection,
.reveal .slides h3::selection,
.reveal .slides h4::selection,
.reveal .slides h5::selection,
.reveal .slides h6::selection {
  color: white;
  background-color: rebeccapurple;
  text-shadow: 1px 1px 2px black;
}

.reveal .slides p,
.reveal .slides ul,
.reveal .slides li {
  font-size: calc(var(--main-font-size));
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

.reveal .slides table {
  margin-top: 1em;
  margin-bottom: 1em;
  table-layout: auto;
  width: auto;
  border-collapse: collapse;
}

.reveal .slides figure {
  display: block;
  max-width: 100%;
  max-height: 100%;
  overflow: visible;
}

.reveal .slides img {
  display: inline-block;
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
}

.reveal .slides th,
.reveal>.slides td {
  padding: 12px 15px;
  border: 2px solid darkgray;
}

.reveal .slides th {
  font-weight: bold;
}

.reveal .slides .footnotes {
  display: none;
}
</style>
