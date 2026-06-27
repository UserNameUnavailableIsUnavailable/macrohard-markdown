<template>
  <figure v-if="isFigure" v-bind="figureAttrs">
    <img v-bind="imgAttrs" data-viewable />
    <figcaption ref="figcaptionEl"><MarkdownContent :nodes="caption" /></figcaption>
  </figure>
  <img v-else v-bind="imgAttrs" data-viewable />
</template>

<script lang="ts" setup>
import type { MarkdownRenderNode } from '@/assets/scripts/markdown/Parser';
import MarkdownContent from './MarkdownContent.vue';

const props = withDefaults(defineProps<{
  display?: 'block' | 'inline';
  attrs?: Record<string, string>;
  caption?: MarkdownRenderNode[];
}>(), {
  display: 'inline',
  attrs: () => ({}),
  caption: () => [],
});

const figcaptionEl = ref<HTMLElement>();

const imageAttributeNames = new Set(['id', 'src', 'alt']);

const hasCaption = computed(() => props.caption.length > 0);
const isFigure = computed(() => props.display === 'block' && hasCaption.value);

const alt = computed(() => {
  return figcaptionEl.value?.textContent ?? props.attrs?.alt ?? '';
});

const imgAttrs = computed(() => {
  const attrs: Record<string, string> = {};
  const source = props.attrs ?? {};
  for (const [name, value] of Object.entries(source)) {
    if (isFigure.value && !imageAttributeNames.has(name)) {
      continue;
    }
    attrs[name] = value;
  }
  attrs.alt = alt.value;
  return attrs;
});

const figureAttrs = computed(() => {
  if (!isFigure.value) {
    return {};
  }
  const attrs: Record<string, string> = {};
  for (const [name, value] of Object.entries(props.attrs ?? {})) {
    if (!imageAttributeNames.has(name)) {
      attrs[name] = value;
    }
  }
  return attrs;
});

onMounted(() => {
    console.log(props.attrs);
});
</script>
