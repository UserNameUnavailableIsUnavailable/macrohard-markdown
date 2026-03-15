<template>
  <UApp>
    <UHeader v-show="headerEnabled" id="__header__">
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
    <UFooter v-show="footerEnabled" id="__footer__">
      <div id="__footer_default__"></div>
    </UFooter>
  </UApp>
</template>

<script lang="ts" setup>
import type { Metadata } from '@/scripts/markdown/types';

const renderedOnServerSide = useState("renderedOnServerSide", () => import.meta.server); // track if this is the first load of the app
const Loaded = ref(false); // whether the app is fully loaded
provide("Loaded", Loaded); // provide the Loaded state to child components so they can react to loading state changes
const metadata = useState<Metadata | null>("metadata", () => null); // metadata required to render the document
onBeforeMount(() => {
  if (metadata.value?.__reserved__.isDirectory) {
    console.log("Rebasing to directory:", documentPath.value);
    rebase(`/${documentPath.value}/`);
  } else {
    rebase("");
  }
});
const headerEnabled = computed(() => {
  return metadata.value?.format === 'html';
});
const footerEnabled = computed(() => {
  return metadata.value?.format === 'html';
});

const route = useRoute(); // access route params for document path
const documentPath = computed(() => { // requested document path
  const pathParam = route.params.path;

  let pathStr = "";
  if (Array.isArray(pathParam)) {
    pathStr = pathParam.join('/'); // join array segments into a single path
  }
  if (pathStr.endsWith(".html")) {
    pathStr = pathStr.substring(0, pathStr.length - 5); // remove .html suffix to get document path
  } else if (pathStr.endsWith("/")) {
    pathStr = `${pathStr}index`; // if path ends with /, treat it as a directory and append index
  }
  return pathStr;
});
watch(() => documentPath.value, async (newDocumentPath) => {
  if (newDocumentPath) {
    const metadataUrl = `${newDocumentPath}.metadata.json`;
    renderedOnServerSide.value = false; // mark that the first load has completed after the initial fetch
    Loaded.value = false; // reset loading state before fetching new metadata
    try {
      const { data: raw, error } = await useFetch(() => `/${documentPath.value}.metadata.json`, {
        responseType: 'json'
      });
      if (error.value) {
        throw createError({
          statusCode: error.value.statusCode || (import.meta.server ? 500 : 404),
          statusMessage: error.value.statusMessage || 'Failed to load content'
        });
      }
      const mt = raw.value as Metadata;
      if (import.meta.client) {
        if (mt.__reserved__.isDirectory) {
          rebase(`/${newDocumentPath}/`);
        } else { // clear base href if not a directory to ensure relative links work correctly
          rebase("");
        }
      }
      metadata.value = mt;
    } catch (error) {
      console.error(`Error fetching metadata from ${metadataUrl}:`, error);
    }
  }
}, {
  immediate: import.meta.server // run this watcher immediately on the server to load the initial document's metadata
});

function rebase(href: string) {
  let baseEl = document.querySelector('base');
  if (!baseEl) {
    baseEl = document.createElement('base');
    document.head.appendChild(baseEl);
  }
  baseEl.setAttribute('href', href);
}
</script>

<style lang="scss">
@use "@/styles/default.scss";
</style>
