<!-- 幻灯片标题页 -->
<template>
  <section id="title-slide">
    <div class="title-page-main">
      <h1 v-html="title_html"></h1>
      <div class="columns author" v-if="author_html">
        <div class="column" v-for="author in author_html" :key="author" v-html="author"></div>
      </div>
      <div class="columns institute" v-if="institute_html">
        <div class="column" v-for="institute in institute_html" :key="institute" v-html="institute"></div>
      </div>
    </div>
    <div class="title-page-additional" v-if="metadata['additional']">
      <InPlaceHtml v-for="item in additional" :key="item" :html="item" />
    </div>
  </section>
</template>

<script lang="ts" setup>
import type { Metadata } from '@/assets/scripts/markdown/types';
import InPlaceHtml from '@/components/InPlaceHtml.vue';
import { DefaultRevealJSParser } from '@/assets/scripts/markdown/Parser';
import { computed } from 'vue';

  const props = defineProps<{
    metadata: Metadata
  }>();

  const additional = computed(() => {
    if (!props.metadata.additional) return [];
    return props.metadata.additional.map(item => {
      DefaultRevealJSParser.parse(item);
      return DefaultRevealJSParser.content;
    });
  });

  const title_html = computed(() => {
    if (!props.metadata.title) return "Untitled Presentation";
    DefaultRevealJSParser.parse(props.metadata.title);
    let html = DefaultRevealJSParser.content;
    const match = html.match(/<p>(.*?)<\/p>/);
    if (match) {
      html = match[1] ?? "Untitled Presentation";
    }
    return html;
  });

  const author_html = computed(() => {
    if (!props.metadata.author) return null;
    if (typeof props.metadata.author === 'string') {
      DefaultRevealJSParser.parse(props.metadata.author);
      return [DefaultRevealJSParser.content];
    }
    return props.metadata.author.map(author => {
      DefaultRevealJSParser.parse(author);
      return DefaultRevealJSParser.content;
    });
  });

  const institute_html = computed(() => {
    if (!props.metadata.institute) return null;
    if (typeof props.metadata.institute === 'string') {
      DefaultRevealJSParser.parse(props.metadata.institute);
      return [DefaultRevealJSParser.content];
    }
    return props.metadata.institute.map(institute => {
      DefaultRevealJSParser.parse(institute);
      return DefaultRevealJSParser.content;
    });
  });

</script>

<style lang="scss" scoped>
#title-slide {
  display: flex !important;
  flex-direction: column;
  justify-content: end;
  align-items: center;
  width: 100%;
  height: 100%;
}

#title-slide div.title-page-main {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
  text-align: center;
}

.reveal .slides .title-page-additional {
  border-top: 2px solid CornflowerBlue; // blue border on top
  // gap between each div
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  gap: 0.5em;
  overflow: auto;
  width: 80%;
  height: 25%;
}

.reveal .slides .title-page-additional p {
  line-height: 1em;
  margin: 0.3em;
  padding: 0;
}

.reveal .slides .author p {
  font-size: 1.25rem;
}

.reveal .slides .institute p {
  font-size: 1.25rem;
}

.columns {
  // wrap if items exceed width
  max-width: 80%;
  max-height: 25%;
  overflow: auto;
  flex-wrap: wrap;
}
</style>
