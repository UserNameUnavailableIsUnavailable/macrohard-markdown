<template>
  <Teleport v-if="targetExists" :to="`#${props.containerId ?? 'references'}`">
    <RawHTML :html="references_list" />
  </Teleport>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';
import RawHTML from './RawHTML.vue';
import tippy from 'tippy.js';
import 'tippy.js/dist/tippy.css';
import 'tippy.js/themes/light-border.css';

const props = defineProps<{
  containerId?: string, // "references" by default
  references: Array<{
    id: string;
    html: string;
  }>
}>();

const dom_parser = new DOMParser();

const references_list = computed(() => {
  const list = props.references.map(ref => {
    const doc = dom_parser.parseFromString(ref.html, 'text/html');
    const csl_entry = doc.body.firstChild as HTMLDivElement;
    csl_entry.id = `ref-${ref.id}`;
    return csl_entry.outerHTML;
  });
  console.log(list);
  return list.join("");
});

const targetExists = ref(false);

onMounted(() => {
  const target = document.getElementById(props.containerId ?? 'references');
  if (target) {
    target.classList.add('references');
  } else {
    console.warn(`References container with id "${props.containerId ?? 'references'}" not found.`);
  }
  targetExists.value = !!target;

  tippy('.citation', {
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
    theme: 'light-border',
    placement: "bottom",
  });
});
</script>

<style>
div.references {
  overflow: visible;
  max-height: none;
  /* Allow the container to expand */
}

/* When all children of a flex container have zero height (which can happen if they have no margin, padding, or content that creates height), the flex container itself can end up with a computed height of zero or a very small value.
However, the parent section (with overflow: auto) may still reserve space for a scrollbar, especially if the browser thinks the content could overflow due to flexbox quirks or rounding errors. */

/* Why does adding margin-bottom fix it?
Adding margin-bottom to .csl-entry ensures that each entry has a non-zero height, so the flex container (and thus the section) has a proper height.
This prevents the browser from reserving space for a scrollbar when it's not needed. */

div.csl-entry {
  /* 引用项之间添加间隙， 否则 section 会出现异常溢出 */
  margin-top: 0.5em;
  margin-bottom: 0.5em;
  display: flex;
  align-items: flex-start;
}

div.csl-left-margin {
  margin-right: 1em;
  display: inline-block;
  user-select: none;
}

div.csl-right-inline {
  display: inline-block;
  box-sizing: border-box;
  white-space: pre-line;
  /* preserve line breaks if present */
}
</style>
