<template>
  <teleport to="head">
    <title>{{ title }}</title>
  </teleport>
  <div class="blog common-layout" ref="scrollEl">
    <el-container class="blog-container" direction="vertical">
      <el-header class="blog-header">
        <div style="text-align: left; display: inline-block;">
          <a style="color: inherit; text-decoration: none;" v-if="metadata.website?.homepage"
            :href="metadata.website.homepage">
            <img v-if="metadata.website.logo" :src="metadata.website.logo"
              :alt="metadata.website.name ?? metadata.website.homepage" />
            <p v-else-if="metadata.website.name">{{ metadata.website.name }}</p>
            <p v-else>{{ metadata.website.homepage }}</p>
          </a>
        </div>
        <div class="widget-bar">
          <el-button circle @click="toggleDark(!isDark)" title="Toggle dark mode">
            <font-awesome-icon style="color: #FFFF99;" v-if="isDark" :icon="faSun" />
            <font-awesome-icon style="color: #C0C0C0;" v-else :icon="faMoon" />
          </el-button>
          <el-button circle class="embed"><font-awesome-icon :icon="faBars" @click="displayList = !displayList" title="Toggle article list." /></el-button>
          <el-button circle class="embed"><font-awesome-icon :icon="faSection" @click="displayToc = !displayToc" title="Toggle table of contents." /></el-button>
          <el-button circle class="shift-in"><font-awesome-icon :icon="faBars" @click="displayShiftInList = !displayShiftInList" title="Toggle article list." /></el-button>
          <el-button circle class="shift-in"><font-awesome-icon :icon="faSection"
              @click="displayShiftInToc = !displayShiftInToc" title="Toggle table of contents." /></el-button>
        </div>
      </el-header>
      <!-- The content of the article. -->
      <el-main class="blog-main" style="overflow: visible;">
        <el-card v-show="displayList" class="blog-list embed" v-if="metadata.sidebar">
          <blog-list :metadata="metadata" />
        </el-card>
        <el-drawer v-model="displayShiftInList" direction="ltr" size="400px" :resizable="true" style="z-index: 2000;">
          <div class="blog-list"><blog-list :metadata="metadata" /></div>
        </el-drawer>
        <el-card class="blog-content">
            <div v-html="contentHtml" ref="mainEl"></div>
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
        </el-card>
        <el-card class="blog-toc embed" v-show="displayToc">
          <blog-toc v-if="scrollEl" :headings="headings" :scroll-container="scrollEl" />
        </el-card>
        <el-drawer v-model="displayShiftInToc" direction="rtl" size="400px" :resizable="true" style="z-index: 2000;">
          <div class="blog-toc"><blog-toc v-if="scrollEl" :headings="headings" :scroll-container="scrollEl" /></div>
        </el-drawer>
      </el-main>
      <!-- The site's footer. -->
      <el-footer v-if="footer_html" class="blog-footer">
        <Footer :html="footer_html" />
      </el-footer>
    </el-container>
  </div>
</template>

<script lang="ts" setup>
import { DefaultHTMLParser, Parser, type TableOfContents } from '@/scripts/markdown/Parser';
import { ElContainer, ElHeader, ElMain, ElFooter, ElButton, ElDrawer, ElCard } from 'element-plus';
import BlogList from './BlogList.vue';
import BlogToc from "./BlogToc.vue";
import { computed, inject, nextTick, ref, useTemplateRef, watch, type Ref } from 'vue';
import Footer from './BlogFooter.vue';
import type { Metadata } from '@/scripts/markdown/Metadata';
import tippy from 'tippy.js';
import 'tippy.js/themes/material.css';
import InPlaceHtml from '../InPlaceHtml.vue';
import { ScrutinizeRuby } from '@/scripts/ScrutinizeRuby';
import { useToggle } from '@vueuse/core';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import { faBars, faMoon, faSection, faSun } from '@fortawesome/free-solid-svg-icons';

const Loaded = inject<Ref<boolean>>("Loaded", ref(false)); // whether the app's content is fully loaded
// global styles, see @/styles/default.scss
document.documentElement.style.setProperty('--main-font-size', '20px');

const props = defineProps<{
  metadata: Metadata
}>();

const emits = defineEmits<{
  (e: "loaded"): void;
}>();

const isDark = inject<Ref<boolean>>("isDark") ?? ref(true);
const toggleDark = useToggle(isDark) as (arg: boolean) => void;
const mainEl = useTemplateRef<HTMLElement>("mainEl");
const scrollEl = useTemplateRef<HTMLElement>("scrollEl");
const headings: Ref<HTMLHeadingElement[]> = ref([]); // all heading elements in the article, used for generating the table of contents and scrollspy
const content = computed(() => `# ${props.metadata.title}\n${props.metadata.content}`); // Markdown 格式的文章原始内容
const contentHtml = ref(""); // 解析后的 HTML 内容
const toc = ref<TableOfContents>([]); // 文章目录
const bibliography = ref<string[]>(); // 参考文献内容
const parser = computed(() => { // Markdown 解析器
  return new Parser(props.metadata);
});
const title = computed(() => {
  if (props.metadata.title) {
    parser.value.parse(props.metadata.title);
    const html = parser.value.content;
    const el = domParser.parseFromString(html, 'text/html');
    return el.body.textContent ?? "Untitled";
  } else {
    return "Untitled";
  }
});
const domParser = new DOMParser();
const displayList = ref(true);
const displayToc = ref(true);
const displayShiftInList = ref(false);
const displayShiftInToc = ref(false);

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
    headings.value = Array.from(mainEl.value?.querySelectorAll("h1, h2, h3, h4, h5, h6") ?? []) as HTMLHeadingElement[];
    console.log("Headings:", headings.value);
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

<style lang="scss">
@use "./style.scss";
</style>
