<script lang="ts" setup>
import AsyncMathRenderer from '@/scripts/markdown/AsyncMathRenderer';
import { watch } from 'vue';

const props = defineProps<{
  run: boolean;
  cdnRoot: string;
}>();

console.log("MathRenderer using CDN root:", props.cdnRoot);

const mathRenderer = new AsyncMathRenderer({
  url: `${props.cdnRoot}mathjax/es5/tex-chtml-full.js`,
  inline_indicator: [['$', '$'], ["\\(", "\\)"]],
  block_indicator: [["$$", "$$"], ["\\[", "\\]"]]
});

watch(() => props.run, (newVal) => {
  if (newVal) {
    mathRenderer.render_all();
  }
});
</script>
