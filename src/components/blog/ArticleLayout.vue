<template>
  <article class="blog">
    <nav class="reading-list" v-if="metadata.sidebar">
      <ArticleSidebar :metadata="metadata" />
    </nav>
    <div class="content">
      <Content :html="content_html" />
    </div>
    <nav v-if="toc.length > 0" class="table-of-contents">
      <ArticleTableOfContents :items="toc" />
    </nav>
    <footer v-if="footer_html" class="footer">
      <Footer :html="footer_html" />
    </footer>
    <References v-if="references && references.length > 0" :references="references" />
  </article>
</template>

<script lang="ts" setup>
// 设置全局样式
document.documentElement.style.setProperty('--main-font-size', '16px');
document.documentElement.style.setProperty('--background-color', '#1A1A1A');
document.documentElement.style.setProperty('--text-color', '#F3F3F3');

import Content from './ArticleContent.vue';
import { DefaultHTMLParser, Parser, type TableOfContents } from '@/scripts/markdown/Parser';
import ArticleSidebar from './ArticleList.vue';
import ArticleTableOfContents from "./ArticleTableOfContents.vue";
import { computed, onMounted, ref, watch } from 'vue';
import Footer from './ArticleFooter.vue';
import type { Metadata } from '@/scripts/markdown/Metadata';
import References from '../RefList.vue';
import tippy from 'tippy.js';
import 'tippy.js/themes/translucent.css';

const props = defineProps<{
  metadata: Metadata
}>();

const content = computed(() => {
  return `# ${props.metadata.title}\n${props.metadata.content}`;
});
const content_html = ref("");
const toc = ref<TableOfContents>([]);

const parser = computed(() => {
  return new Parser(props.metadata);
});

const references = ref<Array<{ id: string, html: string }>>();

watch(content, (content) => {
  parser.value.parse(content);
  content_html.value = parser.value.content;
  toc.value = parser.value.toc;
  references.value = parser.value.references;
}, {
  immediate: true
});

const footer_html = computed(() => {
  if (!props.metadata.footer) return null;
  DefaultHTMLParser.parse(props.metadata.footer);
  return DefaultHTMLParser.content;
});

onMounted(() => {
  tippy('.citation', {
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
    theme: 'translucent',
    placement: "bottom",
  });
});
</script>

<style lang="scss">
.blog {
  background-color: var(--background-color);
  color: var(--text-color);
  transition: 0.3s ease-in-out;
  font-size: var(--main-font-size);
  display: grid;
  grid-template-rows: minmax(90vh, 1fr) auto;
  grid-template-columns: 20% 60% 20%;
  grid-template-areas:
  "reading-list content table-of-contents"
  "footer footer footer";
}

.blog .reading-list {
  height: 75vh;
  position: sticky;
  grid-area: reading-list;
  top: 1rem;
  left: 0;
  background-color: var(--background-color);
  color: var(--text-color);
  padding-left: 5px;
  padding-right: 10px;
  box-sizing: border-box;
  overflow: auto;
}

.blog .table-of-contents {
  height: 75vh;
  position: sticky;
  grid-area: table-of-contents;
  top: 1rem;
  right: 0;
  background-color: var(--background-color);
  color: var(--text-color);
  padding-left: 10px;
  padding-right: 5px;
  box-sizing: border-box;
  overflow: auto;
  margin-left: 5px;
}

.blog .content {
  margin-left: 5px;
  grid-area: content;
  overflow: visible;
}

.blog .footer {
  bottom: 0;
  grid-area: footer;
  border-top: 1px solid var(--text-color);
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
  visibility: hidden;
  text-decoration: none;
}

/* 指针悬停在小节标题上时，其后跟随的锚点元素变为可见 */
.blog h1:hover .header-anchor,
.blog h2:hover .header-anchor,
.blog h3:hover .header-anchor,
.blog h4:hover .header-anchor,
.blog h5:hover .header-anchor,
.blog h6:hover .header-anchor {
  visibility: visible;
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

.blog div:has(> blockquote) {
  background-color: gray;
  margin: 10px auto;
  border-radius: 5px;
  padding-top: 1em;
  padding-bottom: 1em;
}

.blog table {
  margin-left: auto;
  margin-right: auto;
  table-layout: auto;
  width: auto;
}

.blog figure {
  display: block;
  max-width: 100%;
}

.blog img {
  display: inline;
  max-width: 100%;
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

.blog a {
  color: #1E90FF;
  text-decoration: underline;
}
</style>
