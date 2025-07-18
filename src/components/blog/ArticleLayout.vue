<template>
  <article class="BlogLayout">
    <nav class="SideNav" v-if="metadata.sidebar">
      <ArticleSidebar :items="metadata.sidebar" />
    </nav>
    <div class="Content">
      <Content :html="content_html" />
    </div>
    <nav v-if="toc.length > 0" class="SideToC">
      <ArticleTableOfContents :items="toc" />
    </nav>
    <footer v-if="footer_html" class="Footer">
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
@use "@/styles/blog.scss";

.BlogLayout {
  display: grid;
  grid-template-rows: minmax(90vh, 1fr) auto;
  grid-template-columns: 1.5fr 7fr 1.5fr;
  grid-template-areas:
  "nav content toc"
  "footer footer footer";
}

.SideNav {
  height: 75vh;
  position: sticky;
  grid-area: nav;
  top: 1rem;
  left: 0;
  background-color: var(--background-color);
  color: var(--text-color);
  padding-left: 5px;
  padding-right: 10px;
  box-sizing: border-box;
  overflow: auto;
}

.SideToC {
  height: 75vh;
  position: sticky;
  grid-area: toc;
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

.Content {
  margin-left: 5px;
  grid-area: content;
  overflow: visible;
}

.Footer {
  bottom: 0;
  grid-area: footer;
  border-top: 1px solid var(--text-color);
}
</style>
