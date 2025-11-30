<script lang="ts" setup>
import { onMounted } from 'vue';

const props = defineProps<{
  assetsRoot: string;
  container?: HTMLElement;
}>();

declare class Viewer {
  constructor(e: HTMLElement, opt: unknown);
  public static noConflict(): void;
  public hide(): void;
  public show(): void;
  public update(): void;
}


const script_src = `${props.assetsRoot}viewer.min.js`;
const style_src = `${props.assetsRoot}viewer.min.css`;

onMounted(() => {
  const style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = style_src;
  document.head.appendChild(style);
  const script = document.createElement("script");
  script.src = script_src;
  script.async = true;

  script.onload = () => { // 脚本加载后初始化 viewer
    const viewer = new Viewer(props.container ?? document.body, {
      "url": "src",
      filter(image: HTMLImageElement) {
        return image.hasAttribute("data-viewable");
      }
    })
    Viewer.noConflict();
    console.log("Image viewer is initialized.");
  };

  document.body.appendChild(script);
});
</script>

<style>
img[data-viewable] {
  cursor: pointer; /* Makes the cursor look like a magnifying glass */
}
</style>
