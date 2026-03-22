<template>
  <UApp>
      <UHeader v-show="headerEnabled"  id="__header__">
        <template #toggle>
          <div></div>
        </template>
        <template #title>
          <div id="__header_title__"></div>
        </template>
        <template #left>
          <div id="__header_left__"></div>
        </template>
        <div id="__header_default__"></div>
        <template #right>
          <div id="__header_right__"></div>
        </template>
      </UHeader>
    <UMain>
      <NuxtLayout>
        <NuxtPage :metadata="metadata" />
      </NuxtLayout>
    </UMain>
      <UFooter v-show="footerEnabled" id="__footer__" aria-hidden="true">
        <div id="__footer_default__"></div>
      </UFooter>
  </UApp>
</template>

<script lang="ts" setup>
import type { Metadata } from '@/assets/scripts/markdown/types';

const headerEnabled = computed(() => {
  return metadata.value?.format === 'html';
});
const footerEnabled = computed(() => {
  return metadata.value?.format === 'html';
});

const route = useRoute(); // access route params for document path
const documentPath = computed(() => { // requested document path
  // stadardize path parameter
  // e.g., ['blog', 'post']
  // edge cases:
  // ['blog', 'post.html'] => 'blog/post'
  // ['blog', ''] => 'blog'

  // route can be an empty string if the current path is like "www.example.com" (i.e., root path), so we default to "index" in that case
  let pathStr = "index";
  const pathParam = route.params.path;
  if (Array.isArray(pathParam)) {
    pathStr = pathParam.join('/');
    if (pathStr.endsWith('.html')) {
      pathStr = pathStr.slice(0, -5); // remove .html extension if present
    } else if (pathStr.endsWith('/')) {
      pathStr = pathStr.slice(0, -1); // remove trailing slash if present
    }
  }
  return pathStr;
});

const metadata = useState<Metadata | null>("metadata", () => null); // metadata required to render the document

const isDirectory = useState("isDirectory", () => false);

useHead(() => {
  if (isDirectory.value) {
    return {
      base: { href: `/${documentPath.value}/` }
    };
  } else {
    return {
      base: { href: `/${documentPath.value}` }
    };
  }
});

if (import.meta.server) {
  const mt = await useFetch<Metadata>(`/${documentPath.value}.metadata.json`, {
    responseType: 'json'
  });
  isDirectory.value = mt.data.value?.__reserved__.isDirectory ?? false;
  metadata.value = mt.data.value as Metadata|null;
} else {
  watch(() => documentPath.value, async (newDocumentPath) => {
      console.log(`Document path: ${documentPath.value}`);
      // Reset isDirectory so the base tag immediately reflects the new documentPath
      // (without a stale trailing slash). useHead will flush this on the next tick.
      const metadataUrl = `${newDocumentPath}.metadata.json`;
      try {
        const mt = await $fetch<Metadata>(`/${metadataUrl}`, {
          responseType: 'json'
        });
        console.log(`Fetched metadata for ${newDocumentPath}:`, mt);
        isDirectory.value = mt.__reserved__.isDirectory ?? false;
        await nextTick(); // flush the base tag DOM update
        // The browser's resource loader doesn't pick up the new <base href> until
        // after a repaint. nextTick uses microtasks (Promise.then), which run before
        // the browser paints. requestAnimationFrame fires after paint, ensuring the
        // new base is in effect before metadata triggers content rendering.
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
        metadata.value = mt;
      } catch (err) {
        console.error(`An error occurred while handling metadata:`, err);
      }
  }, {
    immediate: false
  });
}

</script>
