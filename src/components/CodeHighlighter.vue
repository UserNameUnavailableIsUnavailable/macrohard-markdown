<script lang="ts" setup>
import CodeHighlighter from '@/scripts/markdown/CodeHighlighter';
import { watch } from 'vue';

const props = defineProps<{
  run: boolean;
  theme: string;
  cdnRoot: string;
}>();

const codeHighlighter = new CodeHighlighter({
  theme: props.theme,
  cdnRoot: `${props.cdnRoot}prismjs/`
});

watch(() => props.run, (newVal) => {
  if (newVal) {
    codeHighlighter.highlight_all();
  }
}, { immediate: true });
</script>
