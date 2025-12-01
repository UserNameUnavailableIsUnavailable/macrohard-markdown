<!-- 幻灯片使用的小组件 -->
<template>
    <div ref="leftWidgets" class="left-widgets">
      <button ref="overviewButton" v-show="toggleOverview" class="slide-widget" id="__OVERVIEW__" description="overview"
        @click="toggleOverview?.()">§</button>
      <button class="slide-widget" id="__FULLSCREEN__" description="fullscreen (F11)"
        @click="toggleFullscreen">🖵</button>
      <button class="slide-widget" id="__FONT_SIZE_RESET__" description="reset font size"
        @click="resetFontSize">↺</button>
      <button class="slide-widget" id="__FONT_SIZE_UP__" description="increase font size"
        @click="increaseFontSize">+</button>
      <button class="slide-widget" id="__FONT_SIZE_DOWN__" description="decrease font size"
        @click="decreaseFontSize">-</button>
      <!-- 直接将描述文本放入 body 中，位置设为 fixed 并调整 z-index 确保能够显示在所有内容上方 -->
      <button v-show="toggleHelp" class="slide-widget" id="__SHORTCUTS_HELP__" description="shortcuts help"
        @click="toggleHelp?.()">?</button>
    </div>
    <div ref="bottomWidgets" class="bottom-widgets">
      <button v-if="toggleMenu" id="__MENU_BUTTON__" class="slide-widget" @click="toggleMenu?.()" description="menu (M)">
        <svg xmlns="http://www.w3.org/2000/svg" fill="rgb(42, 118, 221)" class="bi bi-list" viewBox="0 0 16 16">
          <path fill-rule="evenodd"
            d="M2.5 12a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5z" />
        </svg>
      </button>
      <button v-if="toggleChalkboard" id="__CHALKBOARD_BUTTON__" class="slide-widget" @click="toggleChalkboard?.()"
        description="toogle chalkboard (B)">
        <svg t="1757962762426" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg"
          p-id="1469">
          <path
            d="M170.666667 725.333333a42.666667 42.666667 0 0 0 42.666666 42.666667h153.002667l-97.834667 97.834667 60.330667 60.330666L486.997333 768h50.005334l158.165333 158.165333 60.330667-60.330666L657.664 768H810.666667a42.666667 42.666667 0 0 0 42.666666-42.666667V256h85.333334V170.666667h-384V85.333333h-85.333334v85.333334H85.333333v85.333333h85.333334v469.333333zM256 256h512v426.666667H256V256z"
            fill="#1296db" p-id="1470"></path>
        </svg>
      </button>
      <button v-if="toggleNotesCanvas" id="__BRUSH_BUTTON__" class="slide-widget" @click="toggleNotesCanvas?.()"
        description="toogle notes canvas (C)">
        <svg t="1757962975855" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg"
          p-id="2489">
          <path
            d="M883.2 268.8c-42.666667 55.466667-162.133333 209.066667-260.266667 332.8l-119.466666-128c110.933333-102.4 243.2-226.133333 294.4-273.066667 85.333333-81.066667 162.133333-128 179.2-106.666666 12.8 8.533333-17.066667 76.8-93.866667 174.933333z m-277.333333 358.4l-89.6 110.933333-145.066667-145.066666 106.666667-98.133334 128 132.266667zM42.666667 904.533333s153.6 21.333333 153.6-132.266666c0-85.333333 64-157.866667 149.333333-162.133334l145.066667 149.333334C413.866667 1096.533333 42.666667 904.533333 42.666667 904.533333z"
            p-id="2490" fill="#1296db"></path>
        </svg>
      </button>
    </div>
</template>

<script setup lang="ts">
import tippy from 'tippy.js';
import 'tippy.js/dist/tippy.css';
import 'tippy.js/themes/translucent.css';
import { onMounted, ref } from 'vue';

const props = defineProps<{
  toggleMenu?: (e?: Event) => void;
  toggleHelp?: () => void;
  toggleOverview?: () => void;
  toggleChalkboard?: () => void;
  toggleNotesCanvas?: () => void;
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

const increaseFontSize = () => {
  const currentSize = parseFloat(getComputedStyle(root).getPropertyValue('--main-font-size'));
  change_font_size(currentSize, currentSize + 1, 150);
  document.dispatchEvent(new Event('resize'));
}

const decreaseFontSize = () => {
  const currentSize = parseFloat(
    getComputedStyle(root).
      getPropertyValue('--r-main-font-size')
  );
  change_font_size(currentSize, currentSize - 1, 150);
  document.dispatchEvent(new Event('resize'));
}

const resetFontSize = () => {
  const currentSize = parseFloat(getComputedStyle(root).getPropertyValue('--main-font-size'));
  change_font_size(currentSize, DEFAULT_FONT_SIZE, 150);
  document.dispatchEvent(new Event('resize'));
}

const toggleFullscreen = () => {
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


const bottomWidgets = ref<HTMLDivElement | null>(null);


onMounted(() => {
  tippy("button.slide-widget", {
    allowHTML: true,
    theme: "translucent",
    placement: "right",
    interactive: true,
    onShow(instance) {
      const description = instance.reference.getAttribute('description');
      if (description) {
        instance.setContent(description);
      } else {
        instance.setContent("No description available.");
      }
    }
  });
})
</script>

<style lang="scss">
.left-widgets {
  position: absolute;
  left: 0;
  bottom: var(--widget-size, 2rem);
  width: var(--widget-size, 2rem);
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: start;
  z-index: 150;
}

.bottom-widgets {
  position: absolute;
  left: 0;
  bottom: 0px;
  height: var(--widget-size, 2rem);
  display: flex;
  justify-content: flex-start;
  align-items: center;
  z-index: 150;
}

button.slide-widget {
  padding: 0;
  display: block;
  width: 1.5rem;
  height: 1.5rem;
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

#__FULLSCREEN__ {
  background-color: #fa0092;
}

#__FULLSCREEN__:hover {
  background-color: #d243e6;
}

#__MENU_BUTTON__ svg {
  width: 100%;
  height: 100%;
  display: block;
}

#__SHORTCUTS_HELP__ {
  background-color: #b1c6f1;
}

#__SHORTCUTS_HELP__:hover {
  background-color: #8da9d6;
}

#__OVERVIEW__ {
  background-color: #f1b1b1;
}

#__OVERVIEW__:hover {
  background-color: #d68d8d;
}

button.description {
  position: fixed;
  border: none;
  border-radius: 5px;
  background: #b1c6f1;
  z-index: 9999;
  /* 只是描述文本，在按钮处悬停时弹出，故设置很高的 z-index 不会对主体内容产生影响 */
}
</style>
