<template>
    <!-- 当前项 -->
    <li>
        <div class="item">
            <span class="item-icon">
                <template v-if="props.item.type === 'directory'">
                    <template v-if="expanded">
                        <UIcon @click="toggleExpand()" name="catppuccin:folder-open" />
                    </template>
                    <template v-else>
                        <UIcon name="catppuccin:folder" @click="toggleExpand()" />
                    </template>
                </template>
                <template v-else-if="props.item.type === 'link'">
                    <UIcon v-if="props.item.href" @click="goto(props.item.href)" name="catppuccin:url" />
                </template>
                <template v-else>
                    <UIcon v-if="props.item.href" @click="goto(props.item.href)" name="catppuccin:file" />
                    <UIcon v-else name="mdi:file-alert-outline" />
                </template>
                &nbsp;
            </span>
            <a :href="props.item.href" @click.prevent="goto(props.item.href); toggleExpand(true);"
                :class="{ activated: activated }">
                <!-- 项目名称 -->
                <span v-if="props.item.nameType === 'html'" v-html="props.item.name"></span>
                <span v-else-if="props.item.nameType === 'text'">{{ props.item.name }}</span>
                <span v-else-if="props.item.nameType === 'markdown'"
                    v-html="resolveMarkdownName(props.item.name ?? 'Untitled')"></span>
            </a>
        </div>
    </li>
    <ul v-if="props.item.items && props.item.items.length > 0" v-show="expanded">
        <directory-item v-for="(item, index) in props.item.items" :key="index" :item="item"
            @update:expanded="expanded = $event">
        </directory-item>
    </ul>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from 'vue';
import type { DirectoryItem } from './Directory';
import { Parser } from '@/assets/scripts/markdown/Parser';

const props = defineProps<{
    item: DirectoryItem
}>();

const emits = defineEmits<{
    (e: 'update:expanded', value: boolean): void
}>();

const router = useRouter();

function goto(href?: string) {
    if (typeof href !== "string") {
        return;
    }
    if (router.currentRoute.value.path === href) {
        return;
    }
    router.push(href);
}

const expanded = ref(props.item.expanded);

const toggleExpand = (value?: boolean) => {
    if (props.item.type === "directory") {
        if (typeof value === "boolean") {
            expanded.value = value;
        } else {
            expanded.value = !expanded.value;
        }
    }
};

const activated = computed(
    () => {

        const standardize = (href: string) => {
            // remove .html extension, index suffix, and trailing slash
            if (href.endsWith('.html')) {
                href = href.slice(0, -5);
            }
            if (href.endsWith('/index')) {
                href = href.slice(0, -6);
            }
            if (href.endsWith('/')) {
                href = href.slice(0, -1);
            }
            return href;
        };
        const itemHref = props.item.href;
        if (typeof itemHref !== "string") {
            return false;
        }
        const currentHref = decodeURIComponent(window.location.pathname);
        return standardize(itemHref) === standardize(currentHref);
    }
);

watch([activated, expanded], ([newActivated, newExpanded]) => {
    if (newActivated || newExpanded) {
        emits('update:expanded', true); // 当前节点激活或展开后，告知上级展开
    }
}, { immediate: true });

const markdownParser = new Parser({
    format: "html"
});

function resolveMarkdownName(str: string) {
    markdownParser.parse(str);
    const html = markdownParser.content;
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = html;
    // <div><p>{ get this }</p></div>
    const p = tempDiv.firstChild as HTMLParagraphElement;
    const ret = p?.innerHTML ?? str;
    return ret;
}
</script>

<style scoped lang="scss">
@use "./style.scss";
</style>
