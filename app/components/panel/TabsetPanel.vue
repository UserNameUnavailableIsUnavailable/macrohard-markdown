<template>
    <UTabs v-bind="htmlAttrs" :items="items" :default-value="defaultValue" :class="tabsetClass" :unmount-on-hide="false" variant="link">
        <template #content="{ item }">
            <slot name="content" :item="item as TabsetTabsItem" />
        </template>
    </UTabs>
</template>

<script setup lang="ts">
import type { TabsItem } from '@nuxt/ui';
import type { MarkdownRenderNode, MarkdownTabsetItem } from '@/assets/scripts/markdown/Parser';

const props = defineProps<{
    attrs?: Record<string, string>;
    items: MarkdownTabsetItem[];
}>();

type TabsetTabsItem = TabsItem & {
    children: MarkdownRenderNode[];
};

const htmlAttrs = computed(() => {
    const attrs: Record<string, string> = {};
    for (const [name, value] of Object.entries(props.attrs ?? {})) {
        if (name !== 'class') {
            attrs[name] = value;
        }
    }
    return attrs;
});

const tabsetClass = computed(() => {
    const className = props.attrs?.class ?? '';
    return ['tabset-panel', 'w-full', className].filter(Boolean).join(' ');
});

const items = computed(() => {
    return props.items.map((item, index): TabsetTabsItem => ({
        label: stripHtml(item.labelHtml) || `Tab ${index + 1}`,
        value: String(index),
        children: item.children
    }));
});

const defaultValue = computed(() => {
    const activeIndex = props.items.findIndex(item => item.active);
    return String(activeIndex >= 0 ? activeIndex : 0);
});

function stripHtml(html: string) {
    return html.replace(/<[^>]*>/g, '').trim();
}
</script>