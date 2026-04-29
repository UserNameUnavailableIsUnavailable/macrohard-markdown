<template>
    <UTabs :items="items" class="tabset-panel w-full" :unmount-on-hide="false" variant="link">
        <template #content="{ item, index }">
            <div v-html="item.content" />
        </template>
    </UTabs>
</template>

<script setup lang="ts">
import { faPlaneLock } from '@fortawesome/free-solid-svg-icons';
import TableOfContentsItem from '../toc/TableOfContentsItem.vue';
import type { TabsItem } from '@nuxt/ui';

const props = defineProps<{
    panelEl: HTMLElement;
}>();

type TabPanel = {
    tab: string;
    panel: string;
};

const items = computed(() => {
    const list = new Array<TabPanel>();
    // <div class="panel-tabset">
    // <element role="tab"></element>
    // panel elements
    // <element role="tab"></element>
    // panel elements
    // </div>
    const elements = Array.from(props.panelEl.children) as HTMLElement[];
    elements.forEach((el, index) => {
        if (index === 0) {
            if (el.getAttribute('role') === 'tab') {
                list.push({
                    tab: el.innerHTML || '',
                    panel: '',
                });
            } else {
                list.push({
                    tab: `Tab ${list.length + 1}`,
                    panel: el.outerHTML,
                });
                console.warn('Expected a tab element with role="tab", but found:', el);
            }
        } else {
            if (el.getAttribute("role") == "tab") {
                list.push({
                    tab: el.innerHTML || '',
                    panel: '',
                });
            } else {
                if (list.length > 0) {
                    list[list.length - 1].panel += el.outerHTML;
                }
            }
        }
    });
    const ret = new Array<TabsItem>();
    list.forEach((item, index) => {
        ret.push({
            label: item.tab,
            content: item.panel,
        });
    });
    return ret;
});
</script>