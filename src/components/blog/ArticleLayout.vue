<template>
  <article class="BlogLayout">
    <nav class="SideNav" v-if="metadata.sidebar">
      <ArticleSidebar :items="metadata.sidebar" />
    </nav>
    <nav v-if="toc.length > 0" class="SideToC">
      <ArticleTableOfContents :items="toc" />
    </nav>
    <div class="Content">
      <Content :html="content_html" />
    </div>
    <footer v-if="footer_html" class="Footer">
      <Footer :html="footer_html" />
    </footer>
    <References v-if="references && references.length > 0" :references="references" />
  </article>
</template>

<script lang="ts" setup>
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
  grid-template-columns: auto 1fr;
  grid-template-rows: 1fr auto;
  grid-template-areas:
    "nav content toc"
    "nav footer toc";
  min-height: 100vh;
  gap: 1px;
}

.BlogLayout.NoSidebar {
  grid-template-areas:
    "content toc"
    "footer toc";
}

.SideNav {
  position: sticky;
  grid-area: nav;
  top: 0;
  left: 0;
  height: 75vh;
  width: 300px;
  background-color: var(--background-color);
  color: var(--text-color);
  padding-left: 5px;
  padding-right: 10px;
  box-sizing: border-box;
  overflow: auto;
}

.SideToC {
  position: sticky;
  grid-area: toc;
  top: 0;
  right: 0;
  height: 75vh;
  width: 300px;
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
  overflow: auto;
}
.Footer {
  grid-area: footer;
}
</style>
