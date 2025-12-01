<script lang="ts" setup>
import CodeHighlighter from '@/scripts/markdown/CodeHighlighter';
import { onMounted, onUnmounted, watch } from 'vue';

const props = defineProps<{
  run: boolean;
  theme: string;
  cdnRoot: string;
}>();

watch(() => props.run, (newVal) => {
  if (newVal) {
    const codeHighlighter = new CodeHighlighter({
      theme: props.theme,
      cdnRoot: `${props.cdnRoot}prismjs/`
    });
    codeHighlighter.keep_compatibility_with_rmd();
    codeHighlighter.highlight_all();
  }
}, { immediate: true });

function reRenderOnResize() {
  // Re-highlight code blocks on window resize to adjust line numbers
  if (props.run) {
    const codeHighlighter = new CodeHighlighter({
      theme: props.theme,
      cdnRoot: `${props.cdnRoot}prismjs/`
    });
    codeHighlighter.keep_compatibility_with_rmd();
    codeHighlighter.highlight_all();
    console.log("Re-rendered code blocks on window resize");
  }
}

onMounted(() => {
  document.addEventListener("resize", reRenderOnResize);
});

onUnmounted(() => {
  document.removeEventListener("resize", reRenderOnResize);
});
</script>
