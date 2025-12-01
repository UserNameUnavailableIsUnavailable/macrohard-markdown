<script lang="ts" setup>
import CodeHighlighter from '@/scripts/markdown/CodeHighlighter';
import { watch } from 'vue';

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
</script>
