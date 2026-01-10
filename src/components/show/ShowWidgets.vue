<!-- 幻灯片使用的小组件 -->
<template>
  <div ref="leftWidgets" class="left-widgets">
    <button ref="overviewBtn" v-show="toggleOverview" class="left-widget" data-description="overview"
      @click="toggleOverview?.()">
      <FontAwesomeIcon :icon="faSection" />
    </button>
    <button ref="fullscreenBtn" class="left-widget" data-description="toggle fullscreen (F11)"
      @click="toggleFullscreen">
      <FontAwesomeIcon :icon="isFullscreen ? faMinimize : faMaximize" />
    </button>
    <button ref="resetFontSizeBtn" class="left-widget" data-description="reset font size" @click="resetFontSize">
      <FontAwesomeIcon :icon="faArrowRotateRight" />
    </button>
    <button ref="increaseFontSizeBtn" class="left-widget" data-description="increase font size"
      @click="increaseFontSize">
      <FontAwesomeIcon :icon="faPlus" />
    </button>
    <button ref="decreaseFontSizeBtn" class="left-widget" data-description="decrease font size"
      @click="decreaseFontSize">
      <FontAwesomeIcon :icon="faMinus" />
    </button>
    <!-- 直接将描述文本放入 body 中，位置设为 fixed 并调整 z-index 确保能够显示在所有内容上方 -->
    <button ref="helpBtn" v-show="toggleHelp" class="left-widget" data-description="shortcuts help"
      @click="toggleHelp?.()">
      <FontAwesomeIcon :icon="faQuestion" />
    </button>
    <button ref="pdfExportBtn" class="left-widget" data-description="export as PDF" @click="jumpToPdfExportPage">
      <FontAwesomeIcon :icon="faFilePdf" />
    </button>
  </div>
  <div class="bottom-widgets">
    <button ref="menuBtn" v-show="toggleMenu" class="bottom-widget" @click="toggleMenu?.()" data-description="menu (M)">
      <FontAwesomeIcon :icon="faBars" />
    </button>
    <button ref="chalkboardBtn" v-show="toggleChalkboard" class="bottom-widget" @click="toggleChalkboard?.()"
      data-description="toogle chalkboard (B)">
      <FontAwesomeIcon :icon="faChalkboard" />
    </button>
    <button ref="chalkBtn" v-show="toggleNotesCanvas" class="bottom-widget" @click="toggleNotesCanvas?.()"
      data-description="toogle chalk (C)">
      <FontAwesomeIcon :icon="faPencil" />
    </button>
  </div>
</template>

<script setup lang="ts">
import tippy, { type Props as TippyProps } from 'tippy.js';
import 'tippy.js/dist/tippy.css';
import 'tippy.js/themes/translucent.css';
import { onMounted, onUnmounted, ref, useTemplateRef } from 'vue';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faMinimize, faMaximize, faBars, faChalkboard, faArrowRotateRight, faMinus, faPlus, faQuestion, faSection, faPencil, faFilePdf } from '@fortawesome/free-solid-svg-icons';

function jumpToPdfExportPage() {
  const pdfExportUrl = `${window.location.origin}${window.location.pathname}?print-pdf`;
  const link = document.createElement('a');
  link.href = pdfExportUrl;
  link.target = '_blank';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

const props = defineProps<{
  toggleMenu?: (e?: Event) => void;
  toggleHelp?: () => void;
  toggleOverview?: () => void;
  toggleChalkboard?: () => void;
  toggleNotesCanvas?: () => void;
}>();

const root = document.documentElement;
const DEFAULT_FONT_SIZE = parseFloat(window.getComputedStyle(document.documentElement).getPropertyValue("--main-font-size").trim());

const leftButtons = [
  useTemplateRef("overviewBtn"),
  useTemplateRef("fullscreenBtn"),
  useTemplateRef("resetFontSizeBtn"),
  useTemplateRef("increaseFontSizeBtn"),
  useTemplateRef("decreaseFontSizeBtn"),
  useTemplateRef("helpBtn"),
];

const bottomButtoms = [
  useTemplateRef("menuBtn"),
  useTemplateRef("chalkboardBtn"),
  useTemplateRef("chalkBtn"),
];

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

type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  mozFullScreenElement?: Element | null;
  msFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
  mozCancelFullScreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
};

type FullscreenElement = Element & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  mozRequestFullScreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
};

function getFullscreenElement(): Element | null {
  const doc = document as FullscreenDocument;
  return (
    document.fullscreenElement ||
    doc.webkitFullscreenElement ||
    doc.mozFullScreenElement ||
    doc.msFullscreenElement ||
    null
  );
}

async function requestFullscreen(el: Element): Promise<void> {
  const target = el as FullscreenElement;
  if (target.requestFullscreen) {
    await target.requestFullscreen();
    return;
  }
  if (target.webkitRequestFullscreen) {
    await target.webkitRequestFullscreen();
    return;
  }
  if (target.mozRequestFullScreen) {
    await target.mozRequestFullScreen();
    return;
  }
  if (target.msRequestFullscreen) {
    await target.msRequestFullscreen();
  }
}

async function exitFullscreen(): Promise<void> {
  const doc = document as FullscreenDocument;
  if (document.exitFullscreen) {
    await document.exitFullscreen();
    return;
  }
  if (doc.webkitExitFullscreen) {
    await doc.webkitExitFullscreen();
    return;
  }
  if (doc.mozCancelFullScreen) {
    await doc.mozCancelFullScreen();
    return;
  }
  if (doc.msExitFullscreen) {
    await doc.msExitFullscreen();
  }
}

const toggleFullscreen = () => {
  const current = getFullscreenElement();
  if (current) {
    exitFullscreen().finally(() => onFullscreenChange());
  } else {
    requestFullscreen(document.documentElement).finally(() => onFullscreenChange());
  }
}

const isFullscreen = ref(!!getFullscreenElement());

function onFullscreenChange() {
  isFullscreen.value = !!getFullscreenElement();
  if (isFullscreen.value) {
    console.info("Entered fullscreen mode.");
  } else {
    console.info("Exited fullscreen mode.");
  }
}

function onFullscreenError(ev: Event) {
  console.warn("Fullscreen API error.", ev);
}

onMounted(() => {
  const init: Partial<TippyProps> = {
    allowHTML: true,
    theme: "translucent",
    interactive: true,
    onShow(instance) {
      const description = instance.reference.getAttribute('data-description');
      if (description) {
        instance.setContent(description);
      } else {
        instance.setContent("No description available.");
      }
    }
  };
  const leftBtns = leftButtons.map(btnRef => btnRef.value);
  tippy(leftBtns.filter(v => { return !!v; }), { ...init, placement: 'right' });
  const bottomBtns = bottomButtoms.map(btnRef => btnRef.value);
  tippy(bottomBtns.filter(v => { return !!v; }), { ...init, placement: 'top' });

  document.addEventListener("fullscreenchange", onFullscreenChange);
  document.addEventListener("webkitfullscreenchange", onFullscreenChange as EventListener);
  document.addEventListener("mozfullscreenchange", onFullscreenChange as EventListener);
  document.addEventListener("MSFullscreenChange", onFullscreenChange as EventListener);

  document.addEventListener("fullscreenerror", onFullscreenError);
  document.addEventListener("webkitfullscreenerror", onFullscreenError as EventListener);
});

onUnmounted(() => {
  document.removeEventListener("fullscreenchange", onFullscreenChange);
  document.removeEventListener("webkitfullscreenchange", onFullscreenChange as EventListener);
  document.removeEventListener("mozfullscreenchange", onFullscreenChange as EventListener);
  document.removeEventListener("MSFullscreenChange", onFullscreenChange as EventListener);

  document.removeEventListener("fullscreenerror", onFullscreenError);
  document.removeEventListener("webkitfullscreenerror", onFullscreenError as EventListener);
});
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

.left-widget {
  padding: 0;
  display: block;
  width: 2rem;
  height: 2rem;
  font-size: 1.2rem;
  border-radius: 5px;
  cursor: pointer;
  box-shadow: none;
  background-color: transparent;
  margin: 5px;
  border-style: solid;
  color: var(--text-color);
  background-color: var(--background-color);
}

.left-widget:hover {
  /* reverse color on hover */
  background-color: var(--text-color);
  color: var(--background-color);
}

.bottom-widget {
  padding: 0;
  display: block;
  width: 2rem;
  height: 2rem;
  font-size: 1.2rem;
  border-style: solid;
  border-radius: 5px;
  cursor: pointer;
  box-shadow: none;
  margin: 5px;
  color: var(--text-color, black);
  background-color: var(--background-color, white);
}

.bottom-widget:hover {
  /* reverse color on hover */
  background-color: var(--text-color, black);
  color: var(--background-color, white);
}
</style>
