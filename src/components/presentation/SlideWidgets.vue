<!-- 幻灯片使用的小组件 -->
<template>
  <Teleport to="body">
    <div ref="leftWidgets" class="left-widgets">
      <button class="tool" id="__FONT_SIZE_RESET__" description="reset font size" @click="reset_font_size">↺</button>
      <button class="tool" id="__FONT_SIZE_UP__" description="increase font size" @click="increase_font_size">+</button>
      <button class="tool" id="__FONT_SIZE_DOWN__" description="decrease font size" @click="decrease_font_size">-</button>
      <button class="tool" id="__FULL_SCREEN__" description="toggle full screen (F11)"
        @click="toggle_full_screen">🖵</button>
      <!-- 直接将描述文本放入 body 中，位置设为 fixed 并调整 z-index 确保能够显示在所有内容上方 -->
    </div>
    <div ref="bottomWidgets" class="bottom-widgets" v-if="toggleMenu">
      <button id="__MENU_BUTTON__" class="tool" @click="toggleMenu($event)" description="menu">
        <svg xmlns="http://www.w3.org/2000/svg" fill="rgb(42, 118, 221)" class="bi bi-list" viewBox="0 0 16 16">
          <path fill-rule="evenodd"
            d="M2.5 12a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5z" />
        </svg>
      </button>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import tippy from 'tippy.js';
import 'tippy.js/dist/tippy.css';
import 'tippy.js/themes/translucent.css';
import { ref, watch } from 'vue';

const props = defineProps<{
  toggleMenu?: (e?: Event) => void;
}>();

const root = document.documentElement;
const DEFAULT_FONT_SIZE = parseFloat(window.getComputedStyle(document.documentElement).getPropertyValue("--main-font-size").trim());

console.info(`Default font size: ${DEFAULT_FONT_SIZE}px`);

function change_font_size(from: number, to: number, duration: number) {
  const root = document.documentElement;
  let start_time: number | null = null;

  function step(timestamp: number) {
    if (!start_time) start_time = timestamp;
    const progress = Math.min((timestamp - start_time) / duration, 1);
    const value = from + (to - from) * progress;
    if (value >= 1) {
      root.style.setProperty("--r-main-font-size", `${value}px`);
    }
    if (progress < 1) {
      requestAnimationFrame(step);
    }
  }
  requestAnimationFrame(step);
}

const increase_font_size = () => {
  const currentSize = parseFloat(getComputedStyle(root).getPropertyValue('--main-font-size'));
  change_font_size(currentSize, currentSize + 1, 150);
  window.dispatchEvent(new Event('resize'));
}

const decrease_font_size = () => {
  const currentSize = parseFloat(
    getComputedStyle(root).
      getPropertyValue('--r-main-font-size')
  );
  change_font_size(currentSize, currentSize - 1, 150);
  window.dispatchEvent(new Event('resize'));
}

const reset_font_size = () => {
  const currentSize = parseFloat(getComputedStyle(root).getPropertyValue('--main-font-size'));
  change_font_size(currentSize, DEFAULT_FONT_SIZE, 150);
  window.dispatchEvent(new Event('resize'));
}

const toggle_full_screen = () => {
  const doc = document as {
    fullscreenElement?: Element | null;
    webkitFullscreenElement?: Element | null;
    mozFullScreenElement?: Element | null;
    msFullscreenElement?: Element | null;
    exitFullscreen?: () => Promise<void>;
    webkitExitFullscreen?: () => Promise<void>;
    mozCancelFullScreen?: () => Promise<void>;
    msExitFullscreen?: () => Promise<void>;
  };
  if (!( // 非全屏状态
    doc.fullscreenElement ||  // Standard
    doc.webkitFullscreenElement || // Chrome, Safari
    doc.mozFullScreenElement || // Firefox
    doc.msFullscreenElement // IE / Edge
  )) {
    const e = document.documentElement as {
      requestFullscreen?: () => Promise<void>;
      webkitRequestFullscreen?: () => Promise<void>;
      mozRequestFullScreen?: () => Promise<void>;
      msRequestFullscreen?: () => Promise<void>;
    };
    if (e.requestFullscreen) {
      e.requestFullscreen();
    } else if (e.webkitRequestFullscreen) { /* Safari */
      e.webkitRequestFullscreen();
    } else if (e.mozRequestFullScreen) { /* Firefox */
      e.mozRequestFullScreen();
    } else if (e.msRequestFullscreen) { /* Internet Explorer */
      e.msRequestFullscreen();
    }
  } else {
    if (doc.exitFullscreen) {
      doc.exitFullscreen();
    } else if (doc.webkitExitFullscreen) {
      doc.webkitExitFullscreen();
    } else if (doc.mozCancelFullScreen) {
      doc.mozCancelFullScreen();
    } else if (doc.msExitFullscreen) {
      doc.msExitFullscreen();
    }
  }
  window.dispatchEvent(new Event('resize'));
}

const leftWidgets = ref<HTMLDivElement | null>(null);

watch(leftWidgets, widgets => {
  if (widgets) {
    // Initialize tippy.js for each widget
    let widget = widgets.firstChild as HTMLElement | null;
    while (widget) {
      tippy(widget, {
        appendTo: document.body,
        content: (reference) => {
          const description = reference.getAttribute("description");
          return description ? description : "";
        },
        allowHTML: true,
        interactive: true,
        theme: 'translucent',
        placement: "right",
      });
      widget = widget.nextElementSibling as HTMLElement | null;
    }
  }
}, { immediate: true });

const bottomWidgets = ref<HTMLDivElement | null>(null);

watch(bottomWidgets, widgets => {
  if (widgets) {
    // Initialize tippy.js for each widget
    let widget = widgets.firstChild as HTMLElement | null;
    while (widget) {
      tippy(widget, {
        appendTo: document.body,
        content: (reference) => {
          const description = reference.getAttribute("description");
          return description ? description : "";
        },
        allowHTML: true,
        interactive: true,
        theme: 'translucent',
        placement: "top",
      });
      widget = widget.nextElementSibling as HTMLElement | null;
    }
  }
}, {immediate: true});
</script>

<style scoped>
.left-widgets {
  position: absolute;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: end;
  left: 5px;
  bottom: 60px;
}

.bottom-widgets {
  position: absolute;
  display: flex;
  justify-content: flex-start;
  align-items: start;
  left: 5px;
  bottom: 10px;
}

button.tool {
  padding: 0;
  display: block;
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  box-shadow: none;
  background-color: transparent;
  color: white;
  margin: 5px;
}

#__FONT_SIZE_RESET__ {
  background-color: #ad3434;
}

#__FONT_SIZE_RESET__:hover {
  background-color: #8f3333;
}

#__FONT_SIZE_UP__ {
  background-color: #34ad34;
}

#__FONT_SIZE_UP__:hover {
  background-color: #208a00;
}

#__FONT_SIZE_DOWN__ {
  background-color: #3446ad;
}

#__FONT_SIZE_DOWN__:hover {
  background-color: #0c3691;
}

#__FULL_SCREEN__ {
  background-color: #fa0092;
}

#__FULL_SCREEN__:hover {
  background-color: #d243e6;
}

#__MENU_BUTTON__ svg {
  width: 100%;
  height: 100%;
  display: block;
}

button.description {
  position: fixed;
  border: none;
  border-radius: 5px;
  background: #b1c6f1;
  z-index: 20;
  /* 只是描述文本，在按钮处悬停时弹出，故设置很高的 z-index 不会对主体内容产生影响 */
}
</style>
