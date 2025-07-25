<!-- 幻灯片标题页 -->
<template>
  <section id="title-slide">
    <h1 v-html="title_html"></h1>
    <div class="columns" v-if="author_html">
      <div class="column" v-for="author in author_html" :key="author" v-html="author"></div>
    </div>
    <div class="columns" v-if="institute_html">
      <div class="column" v-for="institute in institute_html" :key="institute" v-html="institute"></div>
    </div>
    <div class="additional" v-if="metadata['additional']">
      <RawHTML v-for="item in additional" :key="item" :html="item"></RawHTML>
    </div>
  </section>
</template>

<script lang="ts" setup>
import type { Metadata } from '@/scripts/markdown/Metadata';
import RawHTML from '@/components/RawHTML.vue';
import { DefaultHTMLParser, DefaultRevealJSParser } from '@/scripts/markdown/Parser';
import { computed } from 'vue';

  const props = defineProps<{
    metadata: Metadata
  }>();

  const additional = computed(() => {
    if (!props.metadata.additional) return [];
    return props.metadata.additional.map(item => {
      DefaultHTMLParser.parse(item);
      return DefaultHTMLParser.content;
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

<style lang="scss" scoped>
.reveal>.slides #title-slide {
  display: flex !important;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
  text-align: center;
}

.reveal>.slides div.additional {
  width: 80%;
  position: absolute;
  display: flex;
  bottom: 0;
  left: 0;
  flex-direction: column; // vertical layout
  flex-wrap: wrap; // typically, one should not define too many additional items
  justify-content: flex-end; // from bottom to top
  align-items: flex-start; // left align
  text-align: left;
  border-top: 2px solid #0d4eff;
}
</style>
