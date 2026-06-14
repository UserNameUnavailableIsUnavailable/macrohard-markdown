<template>
  <pre ref="preEl"><code ref="codeEl" :class="codeClass" v-bind="codeAttrs">{{ code }}</code></pre>
</template>

<script lang="ts" setup>
import { ref, computed, inject, onMounted, watch, type Ref } from 'vue';
import { getSharedCodeHighlighter } from '@/assets/scripts/PrismCodeHighlighter';

const props = defineProps<{
  code: string;
  lang: string;
  attrs?: Record<string, string>;
}>();

const isDark = inject<Ref<boolean>>('isDark') ?? ref(true);
const cdnBase = inject<Ref<string> | string>('cdnBase', '/');
const resolvedCdnBase = computed(() => typeof cdnBase === 'string' ? cdnBase : cdnBase.value);
const attrs = computed(() => props.attrs ?? {});

// fence token 的属性透传到 <code> 上（class 单独处理）。
const codeAttrs = computed(() => {
  const out: Record<string, string> = {};
  for (const [name, value] of Object.entries(attrs.value)) {
    if (name === 'class') continue;
    out[name] = value;
  }
  return out;
});

const codeClass = computed(() => {
  const extra = attrs.value.class ? ` ${attrs.value.class}` : '';
  return `language-${props.lang || 'plain'}${extra}`;
});

const preEl = ref<HTMLPreElement | null>(null);
const codeEl = ref<HTMLElement | null>(null);

async function highlight() {
  if (!preEl.value) return;
  const highlighter = getSharedCodeHighlighter({
    cdnBase: resolvedCdnBase.value,
    theme: isDark.value ? 'prism-twilight' : 'prism-default'
  });
  // 行号兼容、文件名标签与高亮都由高亮器统一处理，作用域限定在本组件根元素。
  await highlighter.prepareAndHighlight(preEl.value.parentElement ?? preEl.value);
}

onMounted(() => {
  highlight();
  watch(isDark, async newIsDark => {
    const highlighter = getSharedCodeHighlighter({
      cdnBase: resolvedCdnBase.value,
      theme: newIsDark ? 'prism-twilight' : 'prism-default'
    });
    highlighter.setTheme(newIsDark ? 'prism-twilight' : 'prism-default');
    await highlight();
  });
});
</script>
