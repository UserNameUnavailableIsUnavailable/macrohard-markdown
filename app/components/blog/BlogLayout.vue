<template>
    <ClientOnly>
        <Teleport to="#__header_left__">
            <a style="color: inherit; text-decoration: none;" v-if="metadata.website?.homepage"
                :href="metadata.website.homepage">
                <img v-if="metadata.website.logo" :src="metadata.website.logo"
                    :alt="metadata.website.name ?? metadata.website.homepage" />
                <p v-else-if="metadata.website.name">{{ metadata.website.name }}</p>
                <p v-else>{{ metadata.website.homepage }}</p>
            </a>
        </Teleport>
    </ClientOnly>

    <ClientOnly>
        <Teleport to="#__header_right__">
            <UTooltip>
                <UButton color="neutral" variant="ghost" class="rounded-full" @click="toggleDark(!isDark)"
                    title="Toggle dark mode">
                    <font-awesome-icon style="color: #FFFF99;" v-if="isDark" :icon="faSun" />
                    <font-awesome-icon style="color: #C0C0C0;" v-else :icon="faMoon" />
                </UButton>

                <UButton v-if="viewportWidth > 1280" color="neutral" variant="ghost" class="rounded-full"
                    title="Toggle article list." @click="displayList = !displayList"><font-awesome-icon
                        :icon="faListUl" />
                </UButton>
                <UButton v-else color="neutral" variant="ghost" class="rounded-full" title="Toggle article list."
                    @click="displayShiftInList = !displayShiftInList"><font-awesome-icon :icon="faListUl" /></UButton>

                <UButton v-if="viewportWidth > 1280" color="neutral" variant="ghost" class="rounded-full"
                    title="Toggle table of contents." @click="displayToc = !displayToc"><font-awesome-icon
                        :icon="faSection" />
                </UButton>
                <UButton v-else color="neutral" variant="ghost" class="rounded-full" title="Toggle table of contents."
                    @click="displayShiftInToc = !displayShiftInToc"><font-awesome-icon :icon="faSection" /></UButton>
            </UTooltip>
        </Teleport>
    </ClientOnly>
    <div class="macrohard-blog">
        <div class="blog-container">
            <!-- The content of the article. -->
            <div class="blog-main" style="overflow: visible;">
                <!-- blog list -->
                <ClientOnly v-if="metadata.tree">
                    <UCard v-show="displayList && viewportWidth > 1280" class="blog-list" variant="outline">
                        <blog-list :metadata="metadata" />
                    </UCard>
                    <USlideover v-show="viewportWidth <= 1280" v-model:open="displayShiftInList" side="left"
                        variant="subtle" style="z-index: 2000;
          --slideover-width: 400px;">
                        <template #body>
                            <div class="blog-list p-4"><blog-list :metadata="metadata" /></div>
                        </template>
                    </USlideover>
                </ClientOnly>

                <UCard class="blog-content" variant="outline">
                    <div ref="mainEl">
                        <ClientOnly>
                            <MarkdownContent :nodes="contentNodes" />
                            <template #fallback>
                                <div v-html="contentHtml"></div>
                            </template>
                        </ClientOnly>
                    </div>
                </UCard>

                <!-- blog toc -->
                <ClientOnly>
                    <UCard v-show="displayToc && viewportWidth > 1280" class="blog-toc" variant="outline">
                        <blog-toc v-if="mainEl" :headings="headings" :scroll-container="mainEl" />
                    </UCard>
                    <USlideover v-show="viewportWidth <= 1280" v-model:open="displayShiftInToc" side="right"
                        variant="subtle" style="z-index: 2000; --slideover-width: 400px;">
                        <template #body>
                            <div class="blog-toc p-4">
                                <blog-toc v-if="mainEl" :headings="headings" :scroll-container="mainEl" />
                            </div>
                        </template>
                    </USlideover>
                </ClientOnly>
            </div>
        </div>
    </div>
    <!-- The site's footer. -->
    <ClientOnly>
        <Teleport to="#__footer_default__" v-if="footerHtml" class="blog-footer">
            <Footer :html="footerHtml" />
        </Teleport>
        <Teleport v-if="footnoteContainer" :to="footnoteContainer">
            <FootnoteList :attrs="{ class: 'footnote-list' }">
                <MarkdownContent :nodes="footnoteNodes" />
            </FootnoteList>
        </Teleport>
        <Teleport v-if="referenceContainer" :to="referenceContainer">
            <Bibliography :attrs="{ class: 'bibliography' }">
                <MarkdownContent :nodes="referenceNodes" />
            </Bibliography>
        </Teleport>
    </ClientOnly>
</template>

<script lang="ts" setup>
import { DefaultHTMLParser, Parser, type FootnoteRenderNode, type MarkdownRenderNode, type ReferenceRenderNode } from '@/assets/scripts/markdown/Parser';
import BlogList from './BlogList.vue';
import BlogToc from "./BlogToc.vue";
import Footer from './BlogFooter.vue';
import Bibliography from '@/components/markdown/Bibliography.vue';
import FootnoteList from '@/components/markdown/FootnoteList.vue';
import MarkdownContent from '@/components/markdown/MarkdownContent.vue';
import type { Metadata } from '@/assets/scripts/markdown/types';
import tippy from 'tippy.js';
import 'tippy.js/themes/material.css';
import { useToggle } from '@vueuse/core';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import { faListUl, faMoon, faSection, faSun } from '@fortawesome/free-solid-svg-icons';
import { parseHTML } from "linkedom";

const props = defineProps<{
    metadata: Metadata
}>();

const emit = defineEmits<{
    (e: 'update:ready', value: boolean): void
}>();

const contentHtml = useState("contentHtml", () => ""); // parsed html
const contentNodes = useState<MarkdownRenderNode[]>("contentNodes", () => []);
const footnoteNodes = useState<FootnoteRenderNode[]>("footnoteNodes", () => []);
const referenceNodes = useState<ReferenceRenderNode[]>("referenceNodes", () => []);
const title = useState("title", () => "Untitled");
const footnoteContainer = ref<HTMLElement | null>(null);
const referenceContainer = ref<HTMLElement | null>(null);

// client side
const isDark = inject<Ref<boolean>>("isDark") ?? ref(true);
provide('rubyPreviewTheme', 'material');
const toggleDark = useToggle(isDark) as (arg: boolean) => void;
const mainEl = useTemplateRef<HTMLElement>("mainEl");
const markdownParser = computed(() => new Parser(props.metadata));
const headings: Ref<HTMLHeadingElement[]> = ref([]); // all heading elements in the article, used for generating the table of contents and scrollspy

// On the client's first run (hydration), SSR already rendered the content so skip re-parsing
// to avoid flickering. DOM operations still run after nextTick so they work on the SSR HTML.
// On subsequent client runs (navigation) and on the server, always parse and update content.
let isFirstLoadOnClient = import.meta.client;

function filterRelocatedNodes(nodes: MarkdownRenderNode[], relocateFootnotes: boolean, relocateReferences: boolean) {
    return nodes.flatMap(node => {
        if (relocateFootnotes && node.type === "footnote_list") return [];
        if (relocateReferences && node.type === "bibliography") return [];
        if ("children" in node) {
            return [{
                ...node,
                children: filterRelocatedNodes(node.children, relocateFootnotes, relocateReferences)
            } as MarkdownRenderNode];
        }
        return [node];
    });
}

function resolveMetadata(mt: Metadata) {
    const websiteSuffix = mt.website?.name ? ` - ${mt.website.name}` : "";
    if (mt.title) {
        const titleResult = markdownParser.value.parse(`${mt.title}`);
        const titleHtml = titleResult.content;
        const { document } = parseHTML(titleHtml);
        const titleText = document.body.parentNode?.textContent || "Untitled";
        title.value = mt.title ? `${titleText}${websiteSuffix}` : `Untitled${websiteSuffix}`;
    } else {
        useHead({ title: `Untitled${websiteSuffix}` });
    }
    // content
    const fullMarkdown = mt.title ? `# ${mt.title}\n${mt.content}` : mt.content;
    const parser = new Parser(mt);
    const result = parser.parse(fullMarkdown);
    const relocateFootnotes = Boolean(mt["footnote-container"]);
    const relocateReferences = Boolean(mt["reference-container"]);
    contentHtml.value = result.content;
    contentNodes.value = filterRelocatedNodes(result.contentNodes, relocateFootnotes, relocateReferences);
    footnoteNodes.value = relocateFootnotes ? result.footnotes : [];
    referenceNodes.value = relocateReferences ? result.references : [];
}

function resolveRelocationContainers() {
    footnoteContainer.value = null;
    referenceContainer.value = null;
    const footnoteContainerId = props.metadata["footnote-container"];
    if (footnoteContainerId && footnoteNodes.value.length > 0) {
        footnoteContainer.value = document.getElementById(footnoteContainerId);
        if (!footnoteContainer.value) {
            console.warn(`Footnote container with Id "${footnoteContainerId}" not found.`);
        }
    }
    const referenceContainerId = props.metadata["reference-container"];
    if (referenceContainerId && referenceNodes.value.length > 0) {
        referenceContainer.value = document.getElementById(referenceContainerId);
        if (!referenceContainer.value) {
            console.warn(`Reference container with Id "${referenceContainerId}" not found.`);
        }
    }
}

if (import.meta.server) {
    watch(() => props.metadata, mt => {
        resolveMetadata(mt);
    }, { immediate: true });
} else {
    onMounted(() => {
        watch(() => props.metadata, async (mt) => {
            if (!isFirstLoadOnClient) {
                resolveMetadata(mt);
            }
            isFirstLoadOnClient = false;
            // Wait for Vue to commit the contentHtml update to the DOM before running DOM operations.
            emit("update:ready", false);
            await nextTick(); // contentHtml is updated and mounted
            resolveRelocationContainers();
            await nextTick();
            installPreviewer();
            numberTitle();
            headings.value = Array.from(mainEl.value?.querySelectorAll("h1, h2, h3, h4, h5, h6") ?? []) as HTMLHeadingElement[];
            console.log("Headings:", headings.value);
            emit("update:ready", true);
        }, {
            immediate: true
        });
    });
}

const viewportWidth = ref(114514);
const displayList = useCookie<boolean>("displayList", { default: () => false });
const displayToc = useCookie<boolean>("displayToc", { default: () => false });
const displayShiftInList = ref(false);
const displayShiftInToc = ref(false);

const footerHtml = computed(() => {
    if (!props.metadata.footer) return null;
    return DefaultHTMLParser.parse(props.metadata.footer).content;
});

function installPreviewer() {
    tippy('a.citation', { // preview references by hovering on citation links
        appendTo: document.body,
        onShow(instance) {
            const cites = instance.reference.getAttribute('data-cites');
            if (cites) {
                const ids = cites.split(' ');
                const entries = ids.map(id => document.getElementById(`ref-${id}`));
                const items = new Array<string>();
                for (const entry of entries) {
                    if (entry) {
                        items.push(entry.outerHTML);
                    }
                }
                instance.setContent(items.join(''));
            } else {
                instance.setContent('No references found.');
            }
        },
        allowHTML: true,
        interactive: true,
        maxWidth: "100%",
        theme: 'material',
        placement: "bottom",
    });
    tippy("a.footnote-ref", { // preview footnotes by hovering on footnote links
        appendTo: document.body,
        theme: 'material',
        allowHTML: true,
        maxWidth: "100%",
        placement: 'top',
        interactive: true,
        onShow(instance) {
            const href = instance.reference.getAttribute('href');
            let content = "No footnote content available.";
            if (href) {
                const id = href.replace(/^#/, '');
                const footnote = document.getElementById(id);
                if (
                    footnote
                ) {
                    content = footnote.innerHTML;
                }
            }
            instance.setContent(content);
        }
    });
}

function numberTitle() {
    const numbers = [0, 0, 0, 0, 0]; // h1 used for the article title only, h2 ~ h6 for section titles
    if (props.metadata["title-numbering"]) {
        const headings = document.querySelectorAll("h2, h3, h4, h5, h6");
        headings.forEach((heading) => {
            const level = parseInt(heading.tagName.slice(1), 10) - 2; // h2 -> 0, h3 -> 1, ...
            // h_x++, h_{x+1} = 0, h_{x+2} = 0, ...
            numbers[level] = (numbers[level] ?? 0) + 1;
            for (let i = level + 1; i < numbers.length; i++) {
                numbers[i] = 0; // Reset lower levels
            }
            // join numbers with dots, ignoring zeros
            const number = numbers.slice(0, level + 1).filter(n => n > 0).join('.');
            heading.innerHTML = `<span class="heading-number">${number}&emsp;</span>${heading.innerHTML}`;
        });
    }
}

function onResize() {
    viewportWidth.value = window.innerWidth;
}

onMounted(() => {
    addEventListener("resize", onResize);
    onResize(); // set initial viewport width
});

onUnmounted(() => {
    removeEventListener("resize", onResize);
});
</script>

<style lang="scss">
@use "./style.scss";
</style>
