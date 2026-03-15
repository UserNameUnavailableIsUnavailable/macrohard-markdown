import { ref, watch } from "vue";
import "@/assets/styles/image-viewer.css";

declare class Viewer {
  constructor(e: HTMLElement, opt: unknown);
  public static noConflict(): void;
  public destroy(): void;
  public hide(): void;
  public show(): void;
  public update(): void;
}

let viewer: Viewer | null = null;

export default function installImageViewer(options: {
  runnable: Ref<boolean>;
  cdnRoot: string;
  element: Ref<HTMLElement> | HTMLElement;
}) {
  const { cdnRoot, element, runnable } = options;

  const scriptSrc = `${cdnRoot}viewerjs/dist/viewer.min.js`;
  const styleSrc = `${cdnRoot}viewerjs/dist/viewer.min.css`;
  const viewerAvailable = ref(false);

  const styleEl = document.createElement("link");
  styleEl.rel = "stylesheet";
  styleEl.href = styleSrc;
  document.head.appendChild(styleEl);

  const scriptEl = document.createElement("script");
  scriptEl.src = scriptSrc;
  scriptEl.async = true;
  scriptEl.onload = () => {
    // 脚本加载后初始化 viewer
    viewerAvailable.value = true;
    console.log("Image viewer is available");
  };
  document.body.appendChild(scriptEl);

  watch(
    () => {
      if (runnable.value && viewerAvailable.value) {
        return unref(element);
      } else {
        return null;
      }
    },
    (newEl: HTMLElement | null) => {
      if (!newEl) {
        viewer?.destroy();
        viewer = null;
      } else {
        viewer = new Viewer(newEl, {
          url: "src",
          filter(image: HTMLImageElement) {
            return image.hasAttribute("data-viewable");
          },
        });
      }
    },
    {
      immediate: true,
    }
  );
}
