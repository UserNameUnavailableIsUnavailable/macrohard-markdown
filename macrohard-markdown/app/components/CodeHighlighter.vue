<script lang="ts" setup>
import CodeHighlighter from '@/scripts/markdown/CodeHighlighter';
import { computed, onMounted, onUnmounted, watch } from 'vue';

const props = defineProps<{
  run: boolean;
  theme: string;
  cdnRoot: string;
}>();

let rawCodeHighlighter: CodeHighlighter | null = null;
const codeHighlighter = computed(() => {
  if (props.run) {
    if (!rawCodeHighlighter) {
      rawCodeHighlighter = new CodeHighlighter({
        theme: props.theme,
        cdnRoot: `${props.cdnRoot}prismjs/`
      });
      rawCodeHighlighter.keep_compatibility_with_rmd();
    }
    return rawCodeHighlighter;
  } else {
    return null;
  }
});

watch(() => props.run, (newVal) => {
  if (newVal) {
    render();
  }
}, { immediate: true });

watch(() => props.theme, () => {
  codeHighlighter.value?.changeTheme(props.theme);
});

function render() {
  codeHighlighter.value?.highlight_all();
}

onMounted(() => {
  document.addEventListener("resize", render);
});

onUnmounted(() => {
  document.removeEventListener("resize", render);
});
</script>
