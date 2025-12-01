<template>
  <div class="blog">
    <div class="main">
      <blog-list v-if="metadata.sidebar" :metadata="markRaw(metadata)" />
      <!-- The list of related articles. -->
      <!-- The content of the article. -->
      <div class="content" ref="contentEl" v-html="content_html">
      </div>
      <!-- ToC for the article. -->
      <blog-toc :headings="headings" :body="contentEl" />
      <!--
      The references of the article.
      If bibliography-location is defined, then references are placed there;
      otherwise, references are placed in a hidden div, but the user can still check references by hovering on reference links.
      -->
      <div v-if="!metadata['bibliography-location'] && references && loaded" v-show="false" v-html="references"></div>
      <Teleport v-if="metadata?.['bibliography-location'] && references && loaded"
        :to="`#${metadata['bibliography-location']}`">
        <div v-html="references"></div>
      </Teleport>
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
import { computed, markRaw, nextTick, ref, watch } from 'vue';
import Footer from './BlogFooter.vue';
import type { Metadata } from '@/scripts/markdown/Metadata';
import tippy from 'tippy.js';
import 'tippy.js/themes/material.css';

// global styles, see @/styles/default.scss
document.documentElement.style.setProperty('--main-font-size', '16px');
document.documentElement.style.setProperty('--background-color', '#1A1A1A');
document.documentElement.style.setProperty('--text-color', '#F3F3F3');

const props = defineProps<{
  metadata: Metadata
}>();

const emits = defineEmits<{
  (e: "update:resolved", value: boolean): void;
}>();

const content = computed(() => `# ${props.metadata.title}\n${props.metadata.content}`); // Markdown 格式的文章原始内容
const content_html = ref(""); // 解析后的 HTML 内容
const toc = ref<TableOfContents>([]); // 文章目录
const references = ref(""); // 参考文献内容
const parser = computed(() => { // Markdown 解析器
  return new Parser(props.metadata);
});
const dom_parser = new DOMParser();
const contentEl = ref<HTMLElement>(); // 文章内容的主元素
const loaded = ref(false);
const headings = ref<HTMLHeadingElement[]>([]); // 所有标题元素

watch(content, content => {
  emits("update:resolved", false);
  parser.value.parse(content);
  content_html.value = parser.value.content;
  toc.value = parser.value.toc;
  references.value = parser.value.references.map(ref => {
    const doc = dom_parser.parseFromString(ref.html, 'text/html');
    const csl_entry = doc.body.firstChild as HTMLDivElement;
    csl_entry.id = `ref-${ref.id}`;
    return csl_entry.outerHTML;
  }).join(""); // 更新参考文献内容
  if (props.metadata["bibliography-location"]) {
    nextTick(() => { // 若定义了锚点位置，则更新引用链接
      document.body.querySelectorAll("a.citation").forEach(el => {
        const a = el as HTMLAnchorElement;
        a.setAttribute("href", `#${props.metadata['bibliography-location']}`);
      });
    });
  }
  nextTick(() => { // 等待内容渲染完成后，进行后续处理
    extractHeadings();
    installReferencePreview();
    installFootnoteList();
    numberTitle();
    emits("update:resolved", true);
  });
  loaded.value = true;
}, {
  immediate: true
});

const footer_html = computed(() => {
  if (!props.metadata.footer) return null;
  DefaultHTMLParser.parse(props.metadata.footer);
  return DefaultHTMLParser.content;
});

function extractHeadings() {
  const headingEls: HTMLHeadingElement[] = [];
  document.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach(h => {
    headingEls.push(h as HTMLHeadingElement);
  });
  headings.value = headingEls;
}

function installReferencePreview() {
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
    theme: 'material',
    placement: "bottom",
  });
}

function installFootnoteList() {
  const footnoteList = document.querySelector(".footnote-list") as HTMLElement | null;
  if (props.metadata["footnotes-location"] && footnoteList) {
    const container = document.getElementById(props.metadata["footnotes-location"]);
    if (container) {
      // it is okay to move the footnote list element like this
      // appendChild moves rather than clones
      container.appendChild(footnoteList);
    } else {
      console.warn(`Footnote container with Id "${props.metadata["footnotes-location"]}" not found.`);
    }
  }
  tippy("a.footnote-ref", { // preview footnotes by hovering on footnote links
    appendTo: document.body,
    theme: 'material',
    allowHTML: true,
    maxWidth: 500,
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

.blog .left {
  text-align: left;
}

.blog .center {
  text-align: center;
}

.blog .right {
  text-align: right;
}

.blog table {
  margin-left: auto;
  margin-right: auto;
  table-layout: auto;
  width: auto;
}

.blog th,
.blog td {
  padding: 12px 15px;
  border: 1px solid #ddd;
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
