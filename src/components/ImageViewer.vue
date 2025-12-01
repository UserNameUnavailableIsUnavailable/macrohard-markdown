<script lang="ts" setup>
import { ref, watch } from 'vue';

const props = defineProps<{
  run: boolean;
  cdnRoot: string;
  container?: HTMLElement;
}>();

declare class Viewer {
  constructor(e: HTMLElement, opt: unknown);
  public static noConflict(): void;
  public destroy(): void;
  public hide(): void;
  public show(): void;
  public update(): void;
}

const scriptSrc = `${props.cdnRoot}viewerjs/dist/viewer.min.js`;
const styleSrc = `${props.cdnRoot}viewerjs/dist/viewer.min.css`;
const viewerAvailable = ref(false);

  const styleEl = document.createElement("link");
  styleEl.rel = "stylesheet";
  styleEl.href = styleSrc;
  document.head.appendChild(styleEl);

  const scriptEl = document.createElement("script");
  scriptEl.src = scriptSrc;
  scriptEl.async = true;
  scriptEl.onload = () => { // 脚本加载后初始化 viewer
    viewerAvailable.value = true;
  };
  document.body.appendChild(scriptEl);

let viewer: Viewer;

watch(() => {
  return props.run && viewerAvailable.value;
}, () => {
  viewer?.destroy();
  viewer = new Viewer(props.container ?? document.body, {
    "url": "src",
    filter(image: HTMLImageElement) {
      return image.hasAttribute("data-viewable");
    }
  })
})
</script>

<style>
img[data-viewable] {
  cursor: pointer; /* Makes the cursor look like a magnifying glass */
}
</style>
