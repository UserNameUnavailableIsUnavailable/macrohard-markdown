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
                    <div v-html="contentHtml" ref="mainEl"></div>
                    <!--
            The references of the article.
            If reference-container is defined, then references are placed there;
            otherwise, references are placed in a hidden div, but the user can still check references by hovering on reference links.
            -->
                    <ClientOnly v-if="referenceItems?.length > 0">
                        <div v-if="!referenceContainer" v-show="false">
                            <InPlaceHtml :html="referenceItems.join('\n')" />
                        </div>
                    </ClientOnly>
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
    </ClientOnly>
</template>

<script lang="ts" setup>
import { DefaultHTMLParser, Parser } from '@/assets/scripts/markdown/Parser';
import BlogList from './BlogList.vue';
import BlogToc from "./BlogToc.vue";
import Footer from './BlogFooter.vue';
import type { Metadata } from '@/assets/scripts/markdown/types';
import tippy from 'tippy.js';
import 'tippy.js/themes/material.css';
import InPlaceHtml from '../InPlaceHtml.vue';
import { ScrutinizeRuby } from '@/assets/scripts/ScrutinizeRuby';
import { useToggle } from '@vueuse/core';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import { faListUl, faMoon, faSection, faSun } from '@fortawesome/free-solid-svg-icons';
import { parseHTML } from "linkedom";
import parser from '~/assets/scripts/markdown/Citations/parser';

const props = defineProps<{
    metadata: Metadata
}>();

const emit = defineEmits<{
    (e: 'update:ready', value: boolean): void
}>();

const contentHtml = useState("contentHtml", () => ""); // parsed html
const referenceItems = useState<string[]>("referenceItems", () => []); // references
const title = useState("title", () => "Untitled");
const referenceContainer = ref<HTMLElement | null>(null);

// client side
const isDark = inject<Ref<boolean>>("isDark") ?? ref(true);
const toggleDark = useToggle(isDark) as (arg: boolean) => void;
const mainEl = useTemplateRef<HTMLElement>("mainEl");
const markdownParser = computed(() => new Parser(props.metadata));
const headings: Ref<HTMLHeadingElement[]> = ref([]); // all heading elements in the article, used for generating the table of contents and scrollspy

// On the client's first run (hydration), SSR already rendered the content so skip re-parsing
// to avoid flickering. DOM operations still run after nextTick so they work on the SSR HTML.
// On subsequent client runs (navigation) and on the server, always parse and update content.
let isFirstLoadOnClient = import.meta.client;

function resolveMetadata(mt: Metadata) {
    const websiteSuffix = mt.website?.name ? ` - ${mt.website.name}` : "";
    if (mt.title) {
        markdownParser.value.parse(`${mt.title}`);
        const titleHtml = markdownParser.value.content;
        const { document } = parseHTML(titleHtml);
        const titleText = document.body.parentNode?.textContent || "Untitled";
        title.value = mt.title ? `${titleText}${websiteSuffix}` : `Untitled${websiteSuffix}`;
    } else {
        useHead({ title: `Untitled${websiteSuffix}` });
    }
    // content
    const fullMarkdown = mt.title ? `# ${mt.title}\n${mt.content}` : mt.content;
    const parser = new Parser(mt);
    parser.parse(fullMarkdown);
    contentHtml.value = parser.content;
    // references
    const references = parser.bibliography;
    referenceItems.value = references.map(ref => {
        const { document } = parseHTML(ref.html);
        const el = document.body.parentNode;
        if (el) {
            Object.assign(el, { id: `ref-${ref.id}` });
            return document.toString();
        } else {
            return ref.html;
        }
    });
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
            console.log("References:", referenceItems.value);
            if (referenceItems.value.length > 0 && props.metadata["reference-container"]) {
                referenceContainer.value = document.getElementById(props.metadata["reference-container"]);
                if (!referenceContainer.value) {
                    console.warn(`Reference container with Id "${props.metadata["reference-container"]}" not found. A hidden reference container will be used instead.`);
                } else {
                    referenceContainer.value.innerHTML = referenceItems.value.join('\n');
                }
            }
            installFootnoteList();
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
    DefaultHTMLParser.parse(props.metadata.footer);
    return DefaultHTMLParser.content;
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
    tippy(
        "ruby",
        {
            appendTo: document.body,
            theme: 'material',
            allowHTML: true,
            maxWidth: "100%",
            placement: 'top',
            interactive: true,
            onShow(instance) {
                const ruby = instance.reference as HTMLElement;
                const el = ScrutinizeRuby(ruby);
                instance.setContent(el ?? "");
            }
        }
    );
}

function installFootnoteList() {
    const footnoteList = document.querySelector(".footnote-list") as HTMLElement | null;
    if (props.metadata["footnote-container"] && footnoteList) {
        const container = document.getElementById(props.metadata["footnote-container"]);
        if (container) {
            // it is okay to move the footnote list element like this
            // appendChild moves rather than clones
            container.appendChild(footnoteList);
        } else {
            console.warn(`Footnote container with Id "${props.metadata["footnote-container"]}" not found.`);
        }
    }
}

function numberTitle() {
    const numbers = [0, 0, 0, 0, 0]; // h1 used for the article title only, h2 ~ h6 for section titles
    if (props.metadata["title-numbering"]) {
        const headings = document.querySelectorAll("h2, h3, h4, h5, h6");
        headings.forEach((heading) => {
            const level = parseInt(heading.tagName[1]) - 2; // h2 -> 0, h3 -> 1, ...
            // h_x++, h_{x+1} = 0, h_{x+2} = 0, ...
            numbers[level]++;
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
