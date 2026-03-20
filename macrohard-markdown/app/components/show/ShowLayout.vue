<template>
  <!-- widgets -->
  <ClientOnly>
    <SlideWidgets v-if="!isCleanMode" :toggle-menu="toggleMenu" :toggle-help="toggleHelp" :toggle-overview="toggleOverview" :toggle-chalkboard="toggleChalkboard" :toggle-notes-canvas="toggleChalk" />
  </ClientOnly>
  <!-- content container -->
  <div class="macrohard-show" ref="container">
    <img v-if="metadata.revealjs?.brand" class="slide-brand" :src="metadata.revealjs.brand" />
    <!-- Some useful slide widgets, e.g., changing font size. -->
    <ClientOnly>
    <div class="reveal deck" ref="revealDeck">
      <div class="slides" ref="slides">
        <!-- The title page, containing the presentation title, authors, and other info. -->
          <TitlePage :metadata="metadata" />
          <!-- The main content of the presentation. -->
          <InPlaceHtml :html="contentHtml" />
      </div>
    </div>
    </ClientOnly>
    <!-- only on server side, for SEO only -->
    <div v-if="isServer" v-show="false" aria-hidden="true" v-html="contentHtml"></div>
  </div>
  <!-- references -->
  <template v-if="referenceItems.length > 0">
    <!-- put references in client side's reference container -->
    <div v-show="false" aria-hidden="true" v-if="!referenceContainer" v-html="referenceItems.join('\n')"></div>
  </template>
  <ClientOnly>
    <UModal v-model:open="showPrintModeTip" @close="showPrintModeTip = false;">
      <template #content>
        <UCard>
          <div class="callout-tip">
            <ul style="line-height: 150%;">
              <li>
                This is the PDF export preview page. Some interactive features are disabled to ensure proper rendering
                of
                slides.
              </li>
              <li>
                To export PDF, you may:
                <ul>
                  <li>
                    press "Ctrl + P" (or "Cmd + P" on Mac) and select "Save as PDF" in the print dialog;
                  </li>
                  <li>
                    right click on this page, and click "Print" to open the print dialog.
                  </li>
                </ul>
              </li>
            </ul>
          </div>
          <template #footer>
            <div class="dialog-footer">
              <UButton color="primary" @click="showPrintModeTip = false">OK</UButton>
            </div>
          </template>
        </UCard>
      </template>
    </UModal>
  </ClientOnly>
</template>

<script lang="ts" setup>
import TitlePage from './ShowTitlePage.vue';
import type { Metadata } from "@/assets/scripts/markdown/types";
import { Parser } from '@/assets/scripts/markdown/Parser';
import InPlaceHtml from '@/components/InPlaceHtml.vue';
import SlideWidgets from './ShowWidgets.vue';
import tippy from 'tippy.js';
import 'tippy.js/themes/light-border.css';
import { ScrutinizeRuby } from '@/assets/scripts/ScrutinizeRuby';
import RevealSlideshow from "@/assets/scripts/Reveal";
import { parseHTML } from 'linkedom';
import { useToggle } from '@vueuse/core';

const props = defineProps<{
  metadata: Metadata
}>();
const emit = defineEmits<{
  (e: 'update:ready', value: boolean): void
}>();

const title = useState("title", () => "Untitled"); // The title of the presentation
const contentHtml = useState("contentHtml", () => ""); // The parsed HTML content of the presentation
const referenceItems = useState<string[]>("referenceItems", () => []); // references

// client side only
const revealDeck = useTemplateRef("revealDeck");
const isCleanMode = import.meta.server || window.location.search.includes('print-pdf');
const showPrintModeTip = ref(isCleanMode);
const parser = computed(() => new Parser(props.metadata)); // Markdown Parser for RevealJS
const referenceContainer = ref<HTMLElement | null>();
const isDark = inject<Ref<boolean>>("isDark") ?? ref(true);
const toggleDark = useToggle(isDark) as (arg: boolean) => void;
const isServer = ref(import.meta.server);

let isFirstLoadOnClient = import.meta.client;

function resolveMetadata(mt) {
  parser.value.parse(mt.title);
  const html = parser.value.content;
  const { document } = parseHTML(html);
  const titleText = document.body.parentNode?.textContent || "Untitled"; // set document title, fallback to "Untitled" if title is empty
  title.value = props.metadata.website?.name ? `${titleText} - ${props.metadata.website.name}` : titleText;
  useHead({
    title: title.value
  });
  // content
  const content = `${props.metadata.content}`;
  parser.value.parse(content);
  contentHtml.value = parser.value.content;
  // references
  const references = parser.value.bibliography;
  referenceItems.value = references.map(ref => {
    const { document } = parseHTML(ref.html);
    const el = document.body.parentNode;
    if (el) {
      Object.assign(el, { id: `ref-${ref.id}` }); // set id for reference item, used for linking from citation
      return document.toString();
    } else {
      return ref.html;
    }
  });
}

const cdnBase = computed(() => {
  return props.metadata?.cdn.endsWith("/") ? props.metadata.cdn : props.metadata?.cdn + "/";
});

if (import.meta.server) {
  watch(() => props.metadata, (mt) => {
    resolveMetadata(mt);
  }, { immediate: true });
} else {
  onMounted(() => {
    isServer.value = false;
    toggleDark(false); // always default to bright mode
    watch(() => props.metadata, async (mt) => {
      if (!isFirstLoadOnClient) {
        resolveMetadata(mt);
      }
      isFirstLoadOnClient = false;
      if (import.meta.client) {
        emit('update:ready', false);
        await nextTick();
        if (referenceItems.value.length > 0 && props.metadata["reference-container"]) {
          referenceContainer.value = document.getElementById(props.metadata["reference-container"]);
          if (!referenceContainer.value) {
            console.warn(`Reference container with Id "${props.metadata["reference-container"]}" not found. A hidden reference container will be used instead.`);
          } else {
            referenceContainer.value.innerHTML = referenceItems.value.join('\n');
          }
        }
        if (isCleanMode) {
          inlineSectionPreamble();
        }
        sectionize();
        installFootnoteList();
        installPreviewer();
        setupReveal(() => {
          emit('update:ready', true);
        });
      }
    }, {
      immediate: true
    });
  });
}


const toggleMenu = ref(); // The togglable menu
const toggleChalkboard = ref();
const toggleChalk = ref();
const toggleHelp = ref();
const toggleOverview = ref();

function installFootnoteList() {
  const fl = document.querySelector(".footnote-list") as HTMLElement | null;
  // If footnote-container is defined, move footnotes to that location
  if (props.metadata["footnote-container"] && fl) {
    const container = document.getElementById(props.metadata["footnote-container"]);
    if (container) {
      container.appendChild(fl);
      fl.style.setProperty("display", "block"); // show footnotes
    } else {
      fl.style.setProperty("display", "none"); // hide footnotes
      console.warn(`Footnote container with Id "${props.metadata["footnote-container"]}" not found.`);
    }
  } else {
    fl?.style.setProperty("display", "none"); // hide footnotes by default
  }
}

function sectionize() {
  // Hoist h2 sections out of the h1 wrapper so that Reveal sees exactly 2 levels:
  // .slides > section[level=2] (horizontal) > section[level=3] (vertical)
  const slidesEl = revealDeck.value?.querySelector('.slides');
  if (slidesEl) {
    const h1Sections = Array.from(slidesEl.querySelectorAll(':scope > section[level="1"]'));
    h1Sections.forEach(h1Section => {
      const h2Sections = Array.from(h1Section.querySelectorAll(':scope > section[level="2"]'));
      let insertionPoint: Element = h1Section;
      h2Sections.forEach(h2 => {
        insertionPoint.insertAdjacentElement('afterend', h2);
        insertionPoint = h2;
      });
      // h1Section now contains only content before the first h2 (the title heading)
    });
  }

  // Get all parent sections
  const parent_sections = Array.from(document.querySelectorAll("section"))
    .filter(section => section.querySelector("section"));
  parent_sections.forEach(section => {
    const subsections = Array.from(section.querySelectorAll("section"));
    // for subsections containing "inline" attributes, merge all its children to its previous sibling
    if (subsections.length > 0) {
      let prev = subsections[0] as HTMLElement;
      const heading = prev.querySelector("h3");
      if (heading?.hasAttribute("inline")) {
        heading.removeAttribute("inline");
      }
      let i = 1;
      while (i < subsections.length) {
        const curr = subsections[i] as HTMLElement;
        const heading = curr.querySelector("h3");
        if (heading?.hasAttribute("inline")) {
          heading.removeAttribute("inline");
          while (curr.firstChild) { // merge all children to previous sibling
            prev.appendChild(curr.firstChild);
          }
          curr.remove();
        } else {
          prev = curr;
        }
        i++;
      }
    }
  });
}

function installPreviewer() {
  tippy("a.footnote-ref", {
    appendTo: document.body,
    theme: 'light-border',
    allowHTML: true,
    maxWidth: "100%",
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
    theme: 'light-border',
    placement: "bottom",
  });
  tippy(
    "ruby",
    {
      appendTo: document.body,
      theme: 'light-border',
      allowHTML: true,
      maxWidth: "100%",
      placement: 'top',
      interactive: true,
      onShow(instance) {
        const ruby = instance.reference as HTMLElement;
        const html = ScrutinizeRuby(ruby);
        instance.setContent(html ?? "");
      }
    }
  );
}

// for nested sections, e.g.,
// <section>
// some non-section preamble
//   <section>
//   ...
//   </section>
// </section>
// we copy the preamble content into each of its child sections
// and remove the preamble from the parent section
function inlineSectionPreamble() {
  const parent_sections = Array.from(document.querySelectorAll("section"))
    .filter(section => section.querySelector("section"));
  parent_sections.forEach(section => {
    const subsections = Array.from(section.querySelectorAll("section"));
    // extract preamble content
    const preambleNodes = new Array<Node>();
    section.childNodes.forEach(node => {
      if (node.nodeName.toLowerCase() !== "section") {
        preambleNodes.push(node);
      }
    });
    preambleNodes.reverse(); // reverse to maintain original order when inserting into subsections
    // inline preamble content into each subsection
    subsections.forEach(subsec => {
      preambleNodes.forEach(node => { // insert preamble after the heading of subsection
        subsec.insertBefore(node.cloneNode(true), subsec.firstChild);
      });
    });
    // remove preamble nodes from parent section
    preambleNodes.forEach(node => {
      section.removeChild(node);
    });
  });
}

const reveal = import.meta.client ? new RevealSlideshow({ cdnBase: cdnBase.value }) : null;

function resize() {
  if (import.meta.server) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  reveal?.layout({
    width: width,
    height: height
  });
}

onMounted(() => {
  window.addEventListener('resize', resize);
});

onUnmounted(() => {
  window.removeEventListener('resize', resize);
});


async function setupReveal(readyCallback?: () => void) {
  if (!reveal) return;
  await reveal.setup(revealDeck.value as HTMLElement,
    {
      plugins: !isCleanMode,
      width: window.innerWidth,
      height: window.innerHeight
    }).then(
      () => {
        toggleChalk.value = reveal.getPlugin("RevealChalkboard")?.toggleNotesCanvas;
        toggleChalkboard.value = reveal.getPlugin("RevealChalkboard")?.toggleChalkboard;
        toggleMenu.value = reveal.getPlugin("RevealMenu")?.toggle;
        toggleHelp.value = reveal.getInstance()?.toggleHelp;
        toggleOverview.value = reveal.getInstance()?.toggleOverview;
        readyCallback?.();
      });
};
</script>

<style lang="scss">
@use "./style.scss";
</style>
