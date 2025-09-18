<template>
  <!-- The brand of the presentation. -->
  <img v-if="metadata.revealjs?.brand" class="slide-brand" :src="metadata.revealjs.brand" />
  <div class="reveal">
    <div class="slides">
      <!-- The title page, containing the presentation title, authors, and other info. -->
      <TitlePage :metadata="metadata" />
      <!-- The main content of the presentation. -->
      <RawHTML :html="content_html" />
    </div>
  </div>
  <!-- Some useful slide widgets, e.g., changing font size. -->
  <SlideWidgets :toggle-menu="toggle_menu" :toggle-help="toggle_help" :toggle-overview="toggle_overview" :toggle-chalkboard="toggle_chalkboard" :toggle-notes-canvas="toggle_notes_canvas" />
  <!--
    The reference list.
    If references-location is defined, then references are placed there;
    otherwise, references are placed in a hidden div, but the user can still check references by hovering on reference links.
  -->
  <div v-if="!metadata['references-location'] && references && mounted" v-show="false" v-html="references"></div>
  <Teleport style="overflow: visible; max-height: none;"
    v-if="metadata?.['references-location'] && references && mounted" :to="`#${metadata['references-location']}`">
    <!-- Since a container is already present, we can use RawHTML so as not to introduce a dummy container. -->
    <RawHTML :html="references" />
  </Teleport>
  <!-- Note that footnotes are hidden by default, unless explicitly move them to a container by setting `references-location`, so as not to affect the layout. -->
</template>

<script lang="ts" setup>
const props = defineProps<{
  metadata: Metadata
}>();

import TitlePage from './SlideTitlePage.vue';
import { computed, inject, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import type { Metadata } from "@/scripts/markdown/Metadata";
// @ts-expect-error this plugin provides no type info
import Reveal from 'reveal.js/dist/reveal.js';
import 'reveal.js/dist/reveal.css';
import { Parser } from '@/scripts/markdown/Parser';
import AsyncMathRenderer from '@/scripts/markdown/AsyncMathRenderer';
import CodeHighlighter from '@/scripts/markdown/CodeHighlighter';
import RawHTML from '../RawHTML.vue';
import SlideWidgets from './SlideWidgets.vue';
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

watch(() => props.metadata, mt => {
  parser.value.parse(mt.content);
  content_html.value = parser.value.content;
  references.value = parser.value.references.map(ref => {
    const doc = dom_parser.parseFromString(ref.html, 'text/html');
    const csl_entry = doc.body.firstChild as HTMLDivElement;
    csl_entry.id = `ref-${ref.id}`;
    return csl_entry.outerHTML;
  }).join(""); // update references
  if (props.metadata["references-location"]) {
    nextTick(() => { // if references-location is defined, then all citations link to that location
      document.body.querySelectorAll("a.citation").forEach(el => {
        const a = el as HTMLAnchorElement;
        a.setAttribute("href", `#${props.metadata['references-location']}`);
      });
    });
  }
}, {
  immediate: true
});

// re-layout the slides when the window is fullscreened
function on_fullscreen_change() {
  Reveal.layout();
  Reveal.configure({
    width: window.innerWidth,
    height: window.innerHeight
  });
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
        margin: 0.1,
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
      document.addEventListener('fullscreenchange', on_fullscreen_change);
    } catch (error) {
      console.error(error);
    }
  });
});

onUnmounted(() => {
  document.removeEventListener('fullscreenchange', on_fullscreen_change);
  document.removeEventListener("resize", adjust_code_block_on_font_size_change);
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
  line-height: 1.5rem;
}

.reveal>.slides section {
  text-align: left;
}

.slide-brand {
  position: fixed;
  top: 5px;
  right: 5px;
  z-index: 0;
}

.reveal:not(.overview)> // 非概览模式（ESC）下

.slides section:not(.present) * {
  // 选取非当前可见的幻灯片内的所有元素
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
  max-height: 100%;
  overflow: visible;
}

.reveal>.slides img {
  display: inline-block;
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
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

.reveal>.slides .footnotes {
  display: none;
}
</style>
