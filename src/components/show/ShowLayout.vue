<template>
  <!-- The brand of the presentation. -->
  <div class="container" ref="container">
    <img v-if="metadata.revealjs?.brand" class="slide-brand" :src="metadata.revealjs.brand" />
    <!-- Some useful slide widgets, e.g., changing font size. -->
    <SlideWidgets v-if="loadPlugins" :toggle-menu="toggle_menu" :toggle-help="toggle_help"
      :toggle-overview="toggle_overview" :toggle-chalkboard="toggle_chalkboard"
      :toggle-notes-canvas="toggle_notes_canvas" />
    <div class="reveal">
      <div class="slides" ref="slides">
        <!-- The title page, containing the presentation title, authors, and other info. -->
        <TitlePage :metadata="metadata" />
        <!-- The main content of the presentation. -->
        <InPlaceHtml :html="content_html" @loaded="onSlidesReady" />
      </div>
    </div>
  </div>
  <!--
    The reference list.
    If reference-container is defined, then references are placed there;
    otherwise, references are placed in a hidden div, but the user can still check references by hovering on reference links.
  -->
  <template v-if="Loaded && bibliography && bibliography.length > 0">
    <teleport :to="`#${metadata['reference-container']}`">
      <InPlaceHtml :html="bibliography.join('')" />
    </teleport>
    <div v-show="false" v-html="bibliography.join('')">
    </div>
  </template>
  <!-- Note that footnotes are hidden by default, unless explicitly move them to a container by setting `reference-container`, so as not to affect the layout. -->
  <el-dialog v-model="showPrintModeTip" width="400px" @close="showPrintModeTip = false;" center>
    <div class="callout-tip">
      <ul style="line-height: 150%;">
        <li>
          This is the PDF export preview page. Some interactive features are disabled to ensure proper rendering of
          slides.
        </li>
        <li>
          To export PDF, you may:
          <ul>
            <li>
              press "Ctrl + P" (or "Cmd + P" on Mac) and select "Save as PDF" in the print dialog;
            </li>
            <li>
              right click on this page, and click "Print" to open the print dialog.
            </li>
          </ul>
        </li>
      </ul>
    </div>
    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" @click="showPrintModeTip = false">
          OK
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup>
import TitlePage from './ShowTitlePage.vue';
import { computed, inject, nextTick, onMounted, onUnmounted, ref, watch, type Ref } from "vue";
import type { Metadata } from "@/scripts/markdown/Metadata";
// @ts-expect-error this plugin provides no type info
import Reveal from 'reveal.js/dist/reveal.js';
// @ts-expect-error this plugin provides no type info
import RevealMenu from './RevealMenu.js';
import "./RevealMenu.css";
import 'reveal.js/dist/reveal.css';
import { Parser } from '@/scripts/markdown/Parser';
import InPlaceHtml from '@/components/InPlaceHtml.vue';
import SlideWidgets from './ShowWidgets.vue';
import { LoadScript, LoadCSS } from '@/scripts/Load';
import tippy from 'tippy.js';
import 'tippy.js/themes/light-border.css';
import { ScrutinizeRuby } from '@/scripts/ScrutinizeRuby';
import { ElDialog, ElButton } from 'element-plus';

const props = defineProps<{
  metadata: Metadata
}>();

const emits = defineEmits<{
  (e: "loaded"): void;
}>();

const Loaded = inject<Ref<boolean>>("Loaded"); // whether the app's content is fully loaded

// whether we are in print-pdf mode (?print-pdf)
const printMode = window.location.search.includes('print-pdf');
const showPrintModeTip = ref(false);

watch(() => Loaded?.value, ld => {
  if (ld && printMode) {
    console.log("Print-PDF mode detected. Some interactive features are disabled.");
    showPrintModeTip.value = true;
  }
});

const loadPlugins = !printMode; // do not load plugins in print-pdf mode

// global styles, see @/styles/default.scss
document.documentElement.style.setProperty('--r-main-font-size', '20px');
document.documentElement.style.setProperty('--main-font-size', 'var(--r-main-font-size)');
document.documentElement.style.setProperty('--background-color', 'white');
document.documentElement.style.setProperty('--text-color', 'black');

const parser = computed(() => {
  return new Parser(props.metadata);
}); // Markdown Parser for RevealJS
const dom_parser = new DOMParser();

const bibliography = ref<string[]>();
const darkMode = inject<Ref<boolean>>("darkMode");

if (darkMode) {
  darkMode.value = false; // light theme for presentation
}

const content_html = ref("");

watch(() => props.metadata, mt => {
  parser.value.parse(mt.content);
  content_html.value = parser.value.content;
  bibliography.value = parser.value.bibliography.map(ref => {
    const doc = dom_parser.parseFromString(ref.html, 'text/html');
    const csl_entry = doc.body.firstChild as HTMLDivElement;
    csl_entry.id = `ref-${ref.id}`;
    return csl_entry.outerHTML;
  }); // update references
  if (props.metadata["reference-container"]) {
    nextTick(() => { // if reference-container is defined, then all citations link to that location
      document.body.querySelectorAll("a.citation").forEach(el => {
        const a = el as HTMLAnchorElement;
        a.setAttribute("href", `#${props.metadata['reference-container']}`);
      });
    });
  }
}, {
  immediate: true
});

async function onSlidesReady() {
  installFootnoteList();
  sectionize();
  installPreviewer();
  if (printMode) {
    inlineSectionPreamble();
  }
  if (loadPlugins) {
    await setupReveal();
  } else {
    await setupRevealWithoutPlugins();
  }
  nextTick(() => {
    emits("loaded"); // notify parent that mounting is complete
  });
}

// re-layout the slides when the window is fullscreened
function relayout() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  console.debug(`Adjusting slide layout to ${width}x${height}`);
  Reveal.configure({
    width: width,
    height: height
  });
  Reveal.layout();
}

const toggle_menu = ref(); // The togglable menu
const toggle_chalkboard = ref();
const toggle_notes_canvas = ref();
const toggle_help = ref();
const toggle_overview = ref();

function installFootnoteList() {
  const fl = document.querySelector(".footnote-list") as HTMLElement | null;
  // If footnote-container is defined, move footnotes to that location
  if (props.metadata["footnote-container"] && fl) {
    const container = document.getElementById(props.metadata["footnote-container"]);
    if (container) {
      container.appendChild(fl);
      fl.style.setProperty("display", "block"); // show footnotes
    } else {
      fl.style.setProperty("display", "none"); // hide footnotes
      console.warn(`Footnote container with Id "${props.metadata["footnote-container"]}" not found.`);
    }
  } else {
    fl?.style.setProperty("display", "none"); // hide footnotes by default
  }
}

function sectionize() {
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
}

function installPreviewer() {
  tippy("a.footnote-ref", {
    appendTo: document.body,
    theme: 'light-border',
    allowHTML: true,
    maxWidth: "100%",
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
    maxWidth: "100%",
    theme: 'light-border',
    placement: "bottom",
  });
  tippy(
    "ruby",
    {
      appendTo: document.body,
      theme: 'light-border',
      allowHTML: true,
      maxWidth: "100%",
      placement: 'top',
      interactive: true,
      onShow(instance) {
        const ruby = instance.reference as HTMLElement;
        const html = ScrutinizeRuby(ruby);
        instance.setContent(html ?? "");
      }
    }
  );
}

// for nested sections, e.g.,
// <section>
// some non-section preamble
//   <section>
//   ...
//   </section>
// </section>
// we copy the preamble content into each of its child sections
// and remove the preamble from the parent section
function inlineSectionPreamble() {
  const parent_sections = Array.from(document.querySelectorAll("section"))
    .filter(section => section.querySelector("section"));
  parent_sections.forEach(section => {
    const subsections = Array.from(section.querySelectorAll("section"));
    // extract preamble content
    const preamble_nodes = new Array<Node>();
    section.childNodes.forEach(node => {
      if (node.nodeName.toLowerCase() !== "section") {
        preamble_nodes.push(node);
      }
    });
    // inline preamble content into each subsection
    subsections.forEach(subsec => {
      preamble_nodes.forEach(node => {
        subsec.insertBefore(node.cloneNode(true), subsec.firstChild);
      });
    });
    // remove preamble nodes from parent section
    preamble_nodes.forEach(node => {
      section.removeChild(node);
    });
  });
}

async function setupRevealWithoutPlugins() {
  // todo: load plugins based on metadata
  const init = {
    plugins: [],
    controls: true,
    progress: true,
    history: true,
    center: false,
    slideNumber: true,
    width: window.innerWidth,
    height: window.innerHeight,
    margin: 0,
    padding: 0,
  };
  try {
    await LoadScript("https://cdn.macrohard.fun/assets/node_modules/@fortawesome/fontawesome-free/js/all.min.js");
    await LoadCSS("https://cdn.macrohard.fun/assets/node_modules/@fortawesome/fontawesome-free/css/all.min.css");
    Reveal.initialize(init);
  } catch (error) {
    console.error(error);
  }
}

async function setupReveal() {
  // todo: load plugins based on metadata
  const pdfUrl = `${window.location.origin}${window.location.pathname}?print-pdf`;
  const init = {
    plugins: [],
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
      titleSelector: "h1, h2, h3",
      custom: [
        {
          title: 'Utilities',
          icon: `<i class="fa-solid fa-toolbox"></i>`,
          content: `<ul class="slide-menu-items">
              <li class="slide-menu-item" >
                <a href="${pdfUrl}" target="_blank">Export to PDF</a>
              </li>
            </ul>`
        },
      ]
    }
  };
  try {
    await LoadScript("https://cdn.macrohard.fun/assets/node_modules/reveal.js-plugins/chalkboard/plugin.js")
      .then(() => {
        console.debug("Reveal.js chalkboard plugin loaded successfully.");
      })
      .catch(err => {
        console.error("Failed to load Reveal.js chalkboard plugin:", err);
      });
    await LoadCSS("https://cdn.macrohard.fun/assets/node_modules/reveal.js-plugins/chalkboard/style.css");
    await LoadScript("https://cdn.macrohard.fun/assets/node_modules/@fortawesome/fontawesome-free/js/all.min.js");
    await LoadCSS("https://cdn.macrohard.fun/assets/node_modules/@fortawesome/fontawesome-free/css/all.min.css");
    // @ts-expect-error RevealMenu is imported above
    init.plugins.push(RevealMenu);
    // @ts-expect-error RevealMenu is mounted on window
    init.plugins.push(window.RevealChalkboard);
    Reveal.initialize(init);
    toggle_menu.value = Reveal.getPlugin("menu").toggle; // RevealJS v4+ way of retrieving a plugin
    // @ts-expect-error RevealChalkboard is mounted on window
    toggle_chalkboard.value = RevealChalkboard.toggleChalkboard;
    // @ts-expect-error RevealChalkboard is mounted on window
    toggle_notes_canvas.value = RevealChalkboard.toggleNotesCanvas;
    toggle_help.value = Reveal.toggleHelp;
    toggle_overview.value = Reveal.toggleOverview;
  } catch (error) {
    console.error(error);
  }
}

onMounted(() => {
  document.addEventListener('resize', relayout);
});

onUnmounted(() => {
  document.removeEventListener('resize', relayout);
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
  height: max-content;
  padding-top: 0;
  padding-left: var(--widget-size); // leave space for widgets
  padding-right: 6px; // prevent horizontal scrollbar
  padding-bottom: var(--widget-size); // leave space for widgets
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

.reveal .slides section.present.stack {
  // 在嵌套幻灯片中，允许与当前可见的父级 section 内容允许交互
  pointer-events: auto;
}

.reveal:not(.overview)> // 非概览模式（ESC）下

.slides section:not(.present) * {
  // 不可见的幻灯片内的所有子元素
  display: none;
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

.reveal .slides th,
.reveal>.slides td {
  padding: 0.75em 1em;
  /* 0.75em vertical padding, 1em horizontal padding */
  border: 2px solid darkgray;
}

.reveal .slides th {
  font-weight: bold;
}

.reveal .slides .footnotes {
  display: none;
}
</style>

<style lang="scss">
@use "./reveal-print.scss";
</style>
