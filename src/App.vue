<template>
  <Teleport v-if="metadata?.favicon" to="head">
    <link rel="icon" type="image/x-icon" :href="metadata.favicon" />
  </Teleport>
  <ImageViewer :assets-root="image_viewer_assets_root" />
  <BlogLayout v-if="metadata?.format === 'html'" :metadata="metadata" />
  <ShowLayout v-else-if="metadata?.format === 'revealjs'" :metadata="metadata" />
</template>

<script lang="ts" setup>
import BlogLayout from '@/components/blog/BlogLayout.vue';
import ImageViewer from './components/ImageViewer.vue';
import { onMounted, computed, inject, provide, watch } from 'vue';
import ShowLayout from './components/show/ShowLayout.vue';
import type { Metadata } from './scripts/markdown/Metadata';
import { ref } from 'vue';
import Panzoom from '@panzoom/panzoom';

const __CDN_ROOT__ = inject("__CDN_ROOT__") as string;

const image_viewer_assets_root = `${__CDN_ROOT__}viewerjs/dist/`

const darkMode = ref(true);
provide("darkMode", darkMode);

const metadata = computed(() => {
  const metadataTag = document.getElementById("__metadata__");
  if (metadataTag) {
    const textContent = metadataTag.textContent ? metadataTag.textContent : "{}";
    const metadata = JSON.parse(textContent) as Metadata;
    if (metadata.base) {
      console.log("Setting base URL:", metadata.base);
      // 如果设置了 base，则在 HTML 头部添加 <base> 标签
      const baseTag = document.createElement("base");
      baseTag.href = `${window.location.origin}/${metadata.base}`;
      document.head.appendChild(baseTag);
    }
    return metadata;
  }
  return null;
});

type MermaidContainer = {
  element: HTMLElement;
  handlers: {
    name: string;
    handler: ((e: unknown) => void);
  }[];
};

const mermaidContainers: MermaidContainer[] = [];
let mermaidRendering = false; // 渲染互斥

function renderMermaid() {
  if (mermaidRendering) { // rendering in progress
    // schedule a retry after a short delay
    setTimeout(renderMermaid, 500);
  }
  mermaidRendering = true;
  import(
    /* @vite-ignore */
    `${__CDN_ROOT__}mermaid/dist/mermaid.esm.min.mjs`
  )
  .then((m) => {
    const mermaid = m.default;
    mermaid.initialize({
      startOnLoad: false,
      theme: darkMode.value ? "dark" : "default",
      flowchart: {
        useMaxWidth: true,
        htmlLabels: true
      },
      themeVariables: {
        fontSize: "var(--main-font-size)"
      },
      securityLevel: "loose", // 允许使用外部资源
    });
    if (mermaidContainers.length > 0) {
      // remove all existing mermaid containers
      mermaidContainers.forEach(container => {
        container.handlers.forEach(handler => {
          container.element.removeEventListener(handler.name, handler.handler);
        });
        container.element.remove(); // remove from DOM
      });
      mermaidContainers.length = 0; // clear the array
    }
    (document.querySelectorAll("pre:has(> code[mermaid])") as NodeListOf<HTMLElement>).forEach((pre) => {
      pre.style.setProperty("display", "none"); // hide original pre element
      // <pre><code mermaid>...</code></pre>
      // create a new container for mermaid diagram next to pre
      // <div class="mermaid">...</div>
      const mermaidContainer = document.createElement("div");
      mermaidContainer.classList.add("mermaid");
      pre.parentNode?.insertBefore(mermaidContainer, pre.nextSibling);
      const codeEl = pre.firstElementChild as HTMLElement;
      codeEl.getAttributeNames().forEach(attr => { // keep all attributes except "mermaid"
        if (attr !== "mermaid") {
          mermaidContainer.setAttribute(attr, codeEl.getAttribute(attr) || "");
        }
      });
      const code = codeEl.textContent || "";
      const uniqueId = 'mermaid-' + Date.now();
      mermaid.render(uniqueId, code)
      .then(({ svg }: { svg: string }) => {
        // mermaidContainer.innerHTML = svg; // insert rendered svg
        // resolve svg as DOM element to manipulate it
        const parser = new DOMParser();
        const doc = parser.parseFromString(svg, "image/svg+xml");
        const svgEl = doc.firstChild as SVGSVGElement;
        svgEl.style.width = "100%";
        svgEl.style.height = "auto";
        mermaidContainer.appendChild(svgEl);
        const obj = Panzoom(svgEl, {
          maxScale: 5,
          minScale: 0.5,
        });
        const wheelHandler = (event: WheelEvent) => {
          event.preventDefault();
          if (event.deltaY < 0) {
            obj.zoomIn();
          } else {
            obj.zoomOut();
          }
        };
        // zoom via mouse wheel
        svgEl.addEventListener("wheel", wheelHandler);
        mermaidContainers.push({
          element: mermaidContainer,
          handlers: [
            {
              name: "wheel",
              handler: wheelHandler as (e: unknown) => void
            }
          ]
        }); // keep track of created containers, so we can remove them when re-rendering
      })
      // @ts-expect-error err has no type info
      .catch(err => {
        console.error("Mermaid render error:", err);
      })
      .finally(() => {
        mermaidRendering = false;
      });
    });
  })
  .catch(err => {
    console.error("Mermaid load error:", err);
  })
  .finally(() => {
    mermaidRendering = false;
  });
}

onMounted(() => {
  document.body.querySelectorAll("[width]").forEach(el => {
    const width = el.getAttribute("width");
    if (width) {
      (el as HTMLElement).style.width = width;
    }
  });
  document.body.querySelectorAll("[height]").forEach(el => {
    const height = el.getAttribute("height");
    if (height) {
      (el as HTMLElement).style.height = height;
    }
  });
  (document.body.querySelectorAll("[color]") as NodeListOf<HTMLElement>).forEach(el => {
    const color = el.getAttribute("color");
    if (color) {
      el.style.setProperty("color", color);
    }
  });
  renderMermaid();
});

watch(() => darkMode.value, () => {
  renderMermaid();
});
</script>

<style lang="scss">
@use "@/styles/default.scss";
</style>
