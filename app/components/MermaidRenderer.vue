<script lang="ts" setup>
import { MermaidRenderer } from '@/assets/scripts/MermaidRenderer';
import { watch } from 'vue';

const props = defineProps<{
  theme?: "dark" | "default";
  cdnRoot: string;
  run: boolean;
}>();

const installedMermaidImages: HTMLElement[] = [];

function renderMermaid() {
  const mermaidRenderer = new MermaidRenderer({
    js: `${props.cdnRoot}mermaid/dist/mermaid.esm.min.mjs`,
    init: {
      startOnLoad: false,
      theme: props.theme ?? "default",
      flowchart: {
        useMaxWidth: true,
        htmlLabels: true
      },
      themeVariables: {
        fontSize: "var(--main-font-size)"
      },
      securityLevel: "loose", // 允许使用外部资源
    }
  });
  // remove existing mermaid containers
  installedMermaidImages.forEach(container => {
    container.remove();
  });
  installedMermaidImages.length = 0; // clear the array
  // inline mermaid rendering
  (document.querySelectorAll("pre:has(> code[mermaid])") as NodeListOf<HTMLElement>).forEach((pre) => {
    pre.style.setProperty("display", "none"); // hide original pre element
    const codeEl = pre.firstElementChild as HTMLElement;
    const overrideImageId = codeEl.getAttribute("data-override-image"); // the rendered svg will replace the image with this id
    let image: HTMLImageElement | null = null;
    if (overrideImageId) {
      image = document.getElementById(overrideImageId) as HTMLImageElement;
      if (!image) {
        console.warn(`Mermaid override image with id "${overrideImageId}" not found.`);
      }
    }
    if (!image) {
      const figure = document.createElement("figure");
      pre.parentNode?.insertBefore(figure, pre.nextSibling); // insert after the pre element
      image = document.createElement("img");
      figure.appendChild(image);
      for (const attr of codeEl.attributes) {
        if (attr.value) {
          figure.setAttribute(attr.name, attr.value);
          image.setAttribute(attr.name, attr.value);
        }
      }
      image.setAttribute("data-viewable", "");
      image.alt = "Mermaid diagram";
      installedMermaidImages.push(image);
    }
    const code = codeEl.textContent || "";
    mermaidRenderer.render(image, code)
  });
}

watch(() => props.run, (newVal) => {
  if (newVal) {
    renderMermaid();
  }
});

watch(() => props.theme, () => {
  renderMermaid();
});
</script>
