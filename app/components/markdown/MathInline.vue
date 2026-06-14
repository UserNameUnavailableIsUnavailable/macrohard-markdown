<template>
  <span ref="mathEl" class="math inline" v-bind="attrs">{{ source }}</span>
</template>

<script lang="ts" setup>
import { getSharedMathJaxRenderer } from '@/assets/scripts/MathJax';

const props = withDefaults(defineProps<{
  formula: string;
  attrs?: Record<string, string>;
}>(), {
  attrs: () => ({})
});

const cdnBase = inject<Ref<string> | string>('cdnBase', '/');
const resolvedCdnBase = computed(() => typeof cdnBase === 'string' ? cdnBase : cdnBase.value);
const mathEl = ref<HTMLElement | null>(null);
const source = computed(() => `$${props.formula}$`);

async function typeset() {
  if (!mathEl.value) {
    return;
  }
  mathEl.value.textContent = source.value;
  const renderer = getSharedMathJaxRenderer({
    cdnBase: resolvedCdnBase.value,
    inlineIndicator: [["$", "$"], ["\\(", "\\)"]],
    blockIndicator: [["$$", "$$"], ["\\[", "\\]"]],
    processEscapes: true,
    scale: 1.5
  });
  await renderer.typesetElement(mathEl.value);
}

onMounted(() => {
  typeset();
});

watch(() => props.formula, () => {
  typeset();
});
</script>
