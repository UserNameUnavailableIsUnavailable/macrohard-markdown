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
    DefaultRevealJSParser.parse(props.metadata.title);
    let html = DefaultRevealJSParser.content;
    const match = html.match(/<p>(.*?)<\/p>/);
    if (match) {
      html = match[1];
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

<style lang="scss">
.reveal .slides #title-slide {
  display: flex !important;
  flex-direction: column;
  justify-content: end;
  align-items: center;
  height: 100%;
}

.reveal .slides #title-slide div.title-page-main {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
  text-align: center;
}

.reveal .slides div.title-page-additional {
  width: 95%;
  border-top: 2px solid CornflowerBlue; // blue border on top
  display: flex;
  flex-direction: column; // vertical layout
  flex-wrap: wrap; // typically, one should not define too many additional items
  justify-content: flex-end; // from bottom to top
  align-items: flex-start; // left align
  text-align: left;
}

.reveal .slides div.title-page-additional p {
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
</style>
