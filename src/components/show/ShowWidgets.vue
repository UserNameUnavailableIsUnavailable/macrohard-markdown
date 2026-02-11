<!-- 幻灯片使用的小组件 -->
<template>
  <div class="bottom-widgets" v-show="!isWidgetsVisible">
    <button class="widget" ref="showWidgets" @click="toggleHideWidgets"
      data-description="show widgets">
      <FontAwesomeIcon :icon="faEye" />
    </button>
  </div>
  <div class="bottom-widgets" v-show="isWidgetsVisible">
    <button class="widget" ref="hideWidgets" @click="toggleHideWidgets"
      data-description="hide widgets">
      <FontAwesomeIcon :icon="faEyeSlash" />
    </button>
    <button ref="menuBtn" v-show="toggleMenu" class="widget" @click="toggleMenu?.()" data-description="menu (M)">
      <FontAwesomeIcon :icon="faBars" />
    </button>
    <button ref="overviewBtn" v-show="toggleOverview" class="widget" data-description="overview"
      @click="toggleOverview?.()">
      <FontAwesomeIcon :icon="faSection" />
    </button>
    <button ref="goBack" @click="goBack" class="widget" data-description="go back"
      :disabled="!hasBackHistory"
    >
      <FontAwesomeIcon :icon="faArrowLeft" />
    </button>
    <button ref="goForward" @click="goForward" class="widget" data-description="go forward"
      :disabled="!hasForwardHistory"
    >
      <FontAwesomeIcon :icon="faArrowRight" />
    </button>
    <button ref="fullscreenBtn" class="widget" data-description="toggle fullscreen (F11)" @click="toggleFullscreen">
      <FontAwesomeIcon :icon="isFullscreen ? faMinimize : faMaximize" />
    </button>
    <button ref="chalkboardBtn" v-show="toggleChalkboard" class="widget" @click="toggleChalkboard?.()"
      data-description="toggle chalkboard (B)">
      <FontAwesomeIcon :icon="faChalkboard" />
    </button>
    <button ref="chalkBtn" v-show="toggleNotesCanvas" class="widget" @click="toggleNotesCanvas?.()"
      data-description="toggle chalk (C)">
      <FontAwesomeIcon :icon="faPencil" />
    </button>
    <button ref="increaseFontSizeBtn" class="widget" data-description="increase font size" @click="increaseFontSize">
      <FontAwesomeIcon :icon="faMagnifyingGlassPlus" />
    </button>
    <button ref="resetFontSizeBtn" class="widget" data-description="reset font size" @click="resetFontSize">
      <FontAwesomeIcon :icon="faMagnifyingGlass" />
    </button>
    <button ref="decreaseFontSizeBtn" class="widget" data-description="decrease font size" @click="decreaseFontSize">
      <FontAwesomeIcon :icon="faMagnifyingGlassMinus" />
    </button>
    <button ref="pdfExportBtn" class="widget" data-description="export as PDF" @click="jumpToPdfExportPage">
      <FontAwesomeIcon :icon="faFilePdf" />
    </button>
    <button ref="toggleDarkMode" class="widget" data-description="toggle dark mode" @click="toggleDark()">
      <font-awesome-icon style="color: white;" v-if="isDark" :icon="faSun" />
      <font-awesome-icon style="color: black" v-else :icon="faMoon" />
    </button>
    <button ref="helpBtn" v-show="toggleHelp" class="widget" data-description="shortcuts help (?)" @click="toggleHelp?.()">
      <FontAwesomeIcon :icon="faKeyboard" />
    </button>
  </div>
</template>

<script setup lang="ts">
import tippy, { type Props as TippyProps } from 'tippy.js';
import 'tippy.js/dist/tippy.css';
import 'tippy.js/themes/translucent.css';
import { computed, inject, onMounted, onUnmounted, ref, useTemplateRef, watch, type Ref } from 'vue';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faMinimize, faMaximize, faBars, faChalkboard, faSection, faPencil, faFilePdf, faEye, faEyeSlash, faMagnifyingGlassPlus, faMagnifyingGlassMinus, faMagnifyingGlass, faKeyboard, faArrowLeft, faArrowRight, faSun, faMoon } from '@fortawesome/free-solid-svg-icons';
import { useToggle } from '@vueuse/core';

const isWidgetsVisible = ref(true);

const initHistoryLen = ref(0); // the initial length of the browser history
const historyLen = ref(0); // current length of the browser history
const virtualHistoryPos = ref(0); // the current position in the virtual history
const virtualHistoryLen = computed(() => { // the length of the virtual history
  return historyLen.value - initHistoryLen.value + 1;
});
const Loaded = inject<Ref<boolean>>("Loaded"); // whether the app's content is fully loaded

watch(() => Loaded?.value, (newVal) => {
  if (newVal) {
    initHistoryLen.value = history.length;
  }
}, { immediate: true });

const isDark = inject<Ref<boolean>>("isDark") ?? ref(true);
const toggleDark = useToggle(isDark);
toggleDark(false); // default to light mode, can be toggled by user

const hasBackHistory = computed(() => {
  return virtualHistoryPos.value > 0;
});

const hasForwardHistory = computed(() => {
  return virtualHistoryPos.value < virtualHistoryLen.value - 1;
});

function onPopState() {
  historyLen.value = history.length;
  virtualHistoryPos.value = virtualHistoryLen.value - 1;
  console.log(`History changed: length=${virtualHistoryLen.value}, virtual pos=${virtualHistoryPos.value}`);
}

function goBack() {
  if (hasBackHistory.value) {
    virtualHistoryPos.value--;
    window.history.back();
  }
}

function goForward() {
  if (hasForwardHistory.value) {
    virtualHistoryPos.value++;
    window.history.forward();
  }
}

function toggleHideWidgets() {
  isWidgetsVisible.value = !isWidgetsVisible.value;
}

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

const bottomButtons = [
  useTemplateRef("overviewBtn"),
  useTemplateRef("fullscreenBtn"),
  useTemplateRef("goBack"),
  useTemplateRef("goForward"),
  useTemplateRef("resetFontSizeBtn"),
  useTemplateRef("increaseFontSizeBtn"),
  useTemplateRef("decreaseFontSizeBtn"),
  useTemplateRef("helpBtn"),
  useTemplateRef("pdfExportBtn"),
  useTemplateRef("showWidgets"),
  useTemplateRef("hideWidgets"),
  useTemplateRef("menuBtn"),
  useTemplateRef("chalkboardBtn"),
  useTemplateRef("toggleDarkMode"),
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
  const bottomBtns = bottomButtons.map(btnRef => btnRef.value);
  tippy(bottomBtns.filter(v => { return !!v; }), { ...init, placement: 'top' });

  // Listen for browser history changes
  window.addEventListener('popstate', onPopState);

  document.addEventListener("fullscreenchange", onFullscreenChange);
  document.addEventListener("webkitfullscreenchange", onFullscreenChange as EventListener);
  document.addEventListener("mozfullscreenchange", onFullscreenChange as EventListener);
  document.addEventListener("MSFullscreenChange", onFullscreenChange as EventListener);

  document.addEventListener("fullscreenerror", onFullscreenError);
  document.addEventListener("webkitfullscreenerror", onFullscreenError as EventListener);
});

onUnmounted(() => {
  window.removeEventListener('popstate', onPopState);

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

.widget {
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

.widget:hover {
  /* reverse color on hover */
  background-color: var(--text-color);
  color: var(--background-color);
}

.widget:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}
</style>
