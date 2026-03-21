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

const renderedOnServerSide = useState("renderedOnServerSide", () => import.meta.server); // track if this is the first load of the app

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

console.log(`Document path: ${documentPath.value}`);

const metadata = useState<Metadata | null>("metadata", () => null); // metadata required to render the document
const mt = await useFetch(`/${documentPath.value}.metadata.json`, {
  responseType: 'json'
});
metadata.value = mt.data.value as Metadata|null;

const baseHref = computed(() => {
  if (metadata.value?.__reserved__.isDirectory) {
    return `/${documentPath.value}/`; // for directories, ensure the base href ends with a slash
  } else {
    return `/${documentPath.value}`; // for files, base href is the document path without trailing slash
  }
});

useHead(() => { // Note that useHead is reactive, so it will update the base href whenever the documentPath changes, which is important for correct resolution of relative links in the rendered markdown content
  return {
    base: { href: baseHref.value }
  };
});

watch(() => documentPath.value, async (newDocumentPath) => {
    const metadataUrl = `${newDocumentPath}.metadata.json`;
    renderedOnServerSide.value = false; // mark that the first load has completed after the initial fetch
    try {
      const mt = await $fetch<Metadata>(`/${metadataUrl}`, {
        responseType: 'json'
      });
      console.log(`Fetched metadata for ${newDocumentPath}:`, mt);
      metadata.value = mt;
    } catch (err) {
      console.error(`An error occurred while handling metadata:`, err);
    }
}, {
  immediate: false // run this watcher immediately on the server to load the initial document's metadata
});

</script>
