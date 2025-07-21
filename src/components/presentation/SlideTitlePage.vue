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
      <p v-for="item in metadata['additional']" :key="item">{{ item }}</p>
    </div>
  </section>
</template>

<script lang="ts" setup>
import type { Metadata } from '@/scripts/markdown/Metadata';
import { DefaultRevealJSParser } from '@/scripts/markdown/Parser';
import { computed } from 'vue';

  const props = defineProps<{
    metadata: Metadata
  }>();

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

<style>
#title-slide {
  display: flex !important;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
  text-align: center;
}

.additional {
  width: 75%;
  display: flex;
  position: absolute;
  flex-direction: column;
  bottom: 0;
  left: 0;
  justify-content: flex-end;
  align-items: flex-start; /* left align flex children */
  text-align: left;        /* left align text */
  padding-left: 5%;
  padding-right: 5%;
  border-top: 2px solid #0d4eff;
}
</style>
