<script lang="ts" setup>
import AsyncMathRenderer from '@/scripts/markdown/AsyncMathRenderer';
import { watch, nextTick } from 'vue';

const props = defineProps<{
  run: boolean;
  cdnRoot: string;
}>();

console.debug("MathRenderer using CDN root:", props.cdnRoot);

const mathRenderer = new AsyncMathRenderer({
  url: `${props.cdnRoot}mathjax/es5/tex-chtml-full.js`,
  inline_indicator: [['$', '$'], ["\\(", "\\)"]],
  block_indicator: [["$$", "$$"], ["\\[", "\\]"]]
});

watch(() => props.run, (newVal) => {
  if (newVal) {
    nextTick(() => {
      mathRenderer.render_all();
    });
  }
});
</script>
