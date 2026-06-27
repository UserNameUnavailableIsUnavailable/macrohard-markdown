<template>
<div v-if="!hideCodeBlock" ref="blockEl" class="code-block">
    <UBadge v-if="fileName" class="code-filename-button" color="neutral">
        {{ fileName }}
    </UBadge>
    <pre ref="preEl"><code :class="codeClass" v-bind="codeAttrs">{{ code }}</code></pre>
</div>
<MermaidGraph v-if="isMermaidBlock" :code="code" :attrs="attrs" />
</template>

<script lang="ts" setup>
import { ref, computed, inject, onMounted, watch, type Ref } from 'vue';
import { getSharedCodeHighlighter } from '@/assets/scripts/PrismCodeHighlighter';
import MermaidGraph from './MermaidGraph.vue';

const props = defineProps<{
    code: string;
    lang: string;
    attrs?: Record<string, string>;
}>();

const isDark = inject<Ref<boolean>>('isDark') ?? ref(true);
const cdnBase = inject<Ref<string> | string>('cdnBase', '/');
const resolvedCdnBase = computed(() => typeof cdnBase === 'string' ? cdnBase : cdnBase.value);
const attrs = computed(() => props.attrs ?? {});
const fileName = computed(() => attrs.value.filename);

const isMermaidBlock = computed(() => {
    return Object.keys(attrs.value).some(name => name.toLowerCase() === 'mermaid');
});

const hideCodeBlock = computed(() => isMermaidBlock.value);

// fence token 的属性透传到 <code> 上（class 单独处理）。
const codeAttrs = computed(() => {
    const out: Record<string, string> = {};
    for (const [name, value] of Object.entries(attrs.value)) {
        if (name === 'class' || name === 'filename' || name.toLowerCase() === 'mermaid') continue;
        out[name] = value;
    }
    return out;
});

const codeClass = computed(() => {
    const extra = attrs.value.class ? ` ${attrs.value.class}` : '';
    return `language-${props.lang || 'plain'}${extra}`;
});

const preEl = ref<HTMLPreElement | null>(null);
const blockEl = ref<HTMLElement | null>(null);

async function highlight() {
    if (hideCodeBlock.value) {
        return;
    }
    if (!blockEl.value) return;
    const highlighter = getSharedCodeHighlighter({
        cdnBase: resolvedCdnBase.value,
        theme: isDark.value ? 'prism-twilight' : 'prism-default'
    });
    // 行号兼容与高亮都由高亮器统一处理，作用域限定在本组件根元素。
    await highlighter.prepareAndHighlight(blockEl.value);
}

onMounted(() => {
    highlight();
    watch(isDark, async newIsDark => {
        if (hideCodeBlock.value) {
            return;
        }
        const highlighter = getSharedCodeHighlighter({
            cdnBase: resolvedCdnBase.value,
            theme: newIsDark ? 'prism-twilight' : 'prism-default'
        });
        highlighter.setTheme(newIsDark ? 'prism-twilight' : 'prism-default');
        await highlight();
    });
});
</script>

<style scoped>
.code-block {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    width: 100%;
    min-width: 0;
}

.code-filename-button {
    align-self: flex-start;
}

.code-block pre {
    width: 100%;
    max-width: 100%;
    margin-top: 0;
    box-sizing: border-box;
}
</style>
