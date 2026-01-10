<template>
  <div class="blog">
    <div class="main">
      <blog-list v-if="metadata.sidebar" :metadata="metadata" />
      <!-- The list of related articles. -->
      <!-- The content of the article. -->
      <div class="content" ref="contentEl" v-html="contentHtml"></div>
      <!-- ToC for the article. -->
      <blog-toc v-if="contentEl" :body="contentEl" />
      <!--
      The references of the article.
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
    </div>
    <!-- The site's footer. -->
    <footer v-if="footer_html" class="footer">
      <Footer :html="footer_html" />
    </footer>
  </div>
</template>

<script lang="ts" setup>
import { DefaultHTMLParser, Parser, type TableOfContents } from '@/scripts/markdown/Parser';
import BlogList from './BlogList.vue';
import BlogToc from "./BlogToc.vue";
import { computed, inject, nextTick, ref, useTemplateRef, watch, type Ref } from 'vue';
import Footer from './BlogFooter.vue';
import type { Metadata } from '@/scripts/markdown/Metadata';
import tippy from 'tippy.js';
import 'tippy.js/themes/material.css';
import InPlaceHtml from '../InPlaceHtml.vue';
import { ScrutinizeRuby } from '@/scripts/ScrutinizeRuby';

const Loaded = inject<Ref<boolean>>("Loaded"); // whether the app's content is fully loaded

// global styles, see @/styles/default.scss
document.documentElement.style.setProperty('--main-font-size', '20px');
document.documentElement.style.setProperty('--background-color', '#1A1A1A');
document.documentElement.style.setProperty('--text-color', '#F3F3F3');

const props = defineProps<{
  metadata: Metadata
}>();

const emits = defineEmits<{
  (e: "loaded"): void;
}>();

const contentEl = useTemplateRef<HTMLDivElement>("contentEl");
const content = computed(() => `# ${props.metadata.title}\n${props.metadata.content}`); // Markdown 格式的文章原始内容
const contentHtml = ref(""); // 解析后的 HTML 内容
const toc = ref<TableOfContents>([]); // 文章目录
const bibliography = ref<string[]>(); // 参考文献内容
const parser = computed(() => { // Markdown 解析器
  return new Parser(props.metadata);
});
const domParser = new DOMParser();

watch(content, content => {
  parser.value.parse(content);
  contentHtml.value = parser.value.content;
  toc.value = parser.value.toc;
  bibliography.value = parser.value.bibliography.map(ref => {
    const doc = domParser.parseFromString(ref.html, 'text/html');
    const csl_entry = doc.body.firstChild as HTMLDivElement;
    csl_entry.id = `ref-${ref.id}`;
    return csl_entry.outerHTML;
  }); // 更新参考文献内容
  console.debug("Bibliography:", bibliography.value);
  if (props.metadata["reference-container"]) {
    nextTick(() => { // 若定义了锚点位置，则更新引用链接
      document.body.querySelectorAll("a.citation").forEach(el => {
        const a = el as HTMLAnchorElement;
        a.setAttribute("href", `#${props.metadata['reference-container']}`);
      });
    });
  }
  nextTick(() => { // 等待内容渲染完成后，进行后续处理
    installFootnoteList();
    installPreviewer();
    numberTitle();
    emits("loaded");
  });
}, {
  immediate: true
});

const footer_html = computed(() => {
  if (!props.metadata.footer) return null;
  DefaultHTMLParser.parse(props.metadata.footer);
  return DefaultHTMLParser.content;
});


function installPreviewer() {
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
    theme: 'material',
    placement: "bottom",
  });
  tippy("a.footnote-ref", { // preview footnotes by hovering on footnote links
    appendTo: document.body,
    theme: 'material',
    allowHTML: true,
    maxWidth: "100%",
    placement: 'top',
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
  tippy(
    "ruby",
    {
      appendTo: document.body,
      theme: 'material',
      allowHTML: true,
      maxWidth: "100%",
      placement: 'top',
      interactive: true,
      onShow(instance) {
        const ruby = instance.reference as HTMLElement;
        const el = ScrutinizeRuby(ruby);
        instance.setContent(el ?? "");
      }
    }
  );
}

function installFootnoteList() {
  const footnoteList = document.querySelector(".footnote-list") as HTMLElement | null;
  if (props.metadata["footnote-container"] && footnoteList) {
    const container = document.getElementById(props.metadata["footnote-container"]);
    if (container) {
      // it is okay to move the footnote list element like this
      // appendChild moves rather than clones
      container.appendChild(footnoteList);
    } else {
      console.warn(`Footnote container with Id "${props.metadata["footnote-container"]}" not found.`);
    }
  }
}

function numberTitle() {
  const numbers = [0, 0, 0, 0, 0]; // h1 used for the article title only, h2 ~ h6 for section titles
  if (props.metadata["title-numbering"]) {
    const headings = document.querySelectorAll("h2, h3, h4, h5, h6");
    headings.forEach((heading) => {
      const level = parseInt(heading.tagName[1]) - 2; // h2 -> 0, h3 -> 1, ...
      // h_x++, h_{x+1} = 0, h_{x+2} = 0, ...
      numbers[level]++;
      for (let i = level + 1; i < numbers.length; i++) {
        numbers[i] = 0; // Reset lower levels
      }
      // join numbers with dots, ignoring zeros
      const number = numbers.slice(0, level + 1).filter(n => n > 0).join('.');
      heading.innerHTML = `<span class="heading-number">${number}&emsp;</span>${heading.innerHTML}`;
    });
  }
}
</script>

<style lang="css">
.blog {
  position: absolute;
  top: 0;
  left: 0;
  color: var(--text-color);
  transition: 0.3s ease-in-out;
  font-size: var(--main-font-size);
  display: flex;
  width: 100vw;
  height: 100vh;
  flex-direction: column;
  justify-content: flex-start;
  align-items: stretch;
}

.blog .main {
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: start;
  overflow: hidden;
  width: 100%;
  height: 100%;
}

.blog .main .list {
  position: sticky;
  float: left;
  top: 0;
  /* required for sticky to engage */
  align-self: flex-start;
  /* ensure it doesn't stretch */
  max-height: 100vh;
  /* stay within viewport height */
  color: var(--text-color);
  box-sizing: border-box;
  width: 15%;
  height: 100%;
  padding-inline: 0.5em;
  overflow: auto;
}

.blog .main .content {
  position: relative;
  line-height: 150%;
  width: 70%;
  height: 100%;
  padding-inline: 0.5em;
  overflow: auto;
}

.blog .main .toc {
  position: sticky;
  top: 0;
  align-self: flex-start;
  color: var(--text-color);
  padding-inline: 0.5em;
  box-sizing: border-box;
  width: 15%;
  height: 100%;
  overflow: auto;
}

.blog .footer {
  width: 100%;
  height: auto;
  border-top: 2px solid var(--text-color);
}

.blog h1 {
  font-size: calc(var(--main-font-size) + 20px);
}

.blog h2 {
  font-size: calc(var(--main-font-size) + 16px);
}

.blog h3 {
  font-size: calc(var(--main-font-size) + 12px);
}

.blog h4 {
  font-size: calc(var(--main-font-size) + 8px);
}

.blog h5 {
  font-size: calc(var(--main-font-size) + 4px);
}

.blog h6 {
  font-size: calc(var(--main-font-size) + 0px);
}

.blog p {
  font-size: var(--main-font-size);
}

/* 小节标题后跟随的锚点元素，默认处于隐藏状态 */
.blog h1 .header-anchor,
.blog h2 .header-anchor,
.blog h3 .header-anchor,
.blog h4 .header-anchor,
.blog h5 .header-anchor,
.blog h6 .header-anchor {
  display: none;
}

/* 指针悬停在小节标题上时，其后跟随的锚点元素变为可见 */
.blog h1:hover .header-anchor,
.blog h2:hover .header-anchor,
.blog h3:hover .header-anchor,
.blog h4:hover .header-anchor,
.blog h5:hover .header-anchor,
.blog h6:hover .header-anchor {
  display: inline;
}

.blog table {
  margin-left: auto;
  margin-right: auto;
  table-layout: auto;
  width: auto;
  border-collapse: collapse;
}

.blog th,
.blog td {
  padding: 0.75em 1em; /* 0.75em vertical padding, 1em horizontal padding */
  border: 2px solid #ddd;
}

.blog th {
  font-weight: bold;
}

.blog tr:nth-child(0) {
  background-color: gray;
}

.blog .footnote-list {
  border-top: 2px dotted var(--text-color);
}
</style>
